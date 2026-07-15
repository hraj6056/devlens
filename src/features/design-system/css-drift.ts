import "server-only";
import { analyze } from "@projectwallace/css-analyzer";
import { parseColor, deltaE, hasAlpha, type Rgb } from "./lib/color";

export type CssDriftItem = {
  color: string;
  count: number;
  token: string | null;
  delta: number;
  fix: string | null; // e.g. var(--color-accent)
};

export type CssDriftResult = {
  ok: boolean;
  error?: string;
  url: string;
  sheets: number;
  cssBytes: number;
  tokensFound: number;
  usedColors: number;
  replace: CssDriftItem[]; // hardcoded literal == a token value → use var()
  near: CssDriftItem[];
  orphan: CssDriftItem[];
  translucent: CssDriftItem[];
};

const MAX_SHEETS = 20;
const MAX_TOTAL = 4 * 1024 * 1024;
const COLOR_DECL = /(#[0-9a-fA-F]{3,8}|rgba?\([^)]+\)|hsla?\([^)]+\))/;
const EXACT = 2.3;
const NEAR = 12;

/** Collect inline <style> + linked stylesheet CSS from a page. */
async function fetchPageCss(url: string): Promise<{ css: string; sheets: number }> {
  const html = await (await fetch(url, { signal: AbortSignal.timeout(15_000), redirect: "follow" })).text();
  const inline = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]).join("\n");
  const links: string[] = [];
  for (const m of html.matchAll(/<link\b[^>]*>/gi)) {
    if (!/rel=["']?stylesheet/i.test(m[0])) continue;
    const href = m[0].match(/href=["']([^"']+)["']/i)?.[1];
    if (!href) continue;
    try {
      links.push(new URL(href, url).href);
    } catch {
      /* skip */
    }
  }
  let css = inline;
  let sheets = 0;
  for (const href of links.slice(0, MAX_SHEETS)) {
    if (css.length >= MAX_TOTAL) break;
    try {
      const r = await fetch(href, { signal: AbortSignal.timeout(10_000) });
      if (r.ok) {
        css += "\n" + (await r.text());
        sheets++;
      }
    } catch {
      /* skip */
    }
  }
  return { css, sheets };
}

/** Design tokens = color-valued CSS custom properties declared in the stylesheet. */
function extractCssTokens(css: string): { name: string; rgb: Rgb }[] {
  const tokens: { name: string; rgb: Rgb }[] = [];
  for (const m of css.matchAll(/(--[\w-]+)\s*:\s*(#[0-9a-fA-F]{3,8}|rgba?\([^)]+\)|hsla?\([^)]+\))/g)) {
    // Skip Tailwind-internal utility vars (--tw-ring-*, --tw-gradient-*, …) — not design tokens.
    if (/^--tw-/.test(m[1])) continue;
    const rgb = parseColor(m[2]);
    if (rgb) tokens.push({ name: m[1].replace(/^--/, ""), rgb });
  }
  return tokens;
}

function nearest(tokens: { name: string; rgb: Rgb }[], rgb: Rgb) {
  let best: { name: string; d: number } | null = null;
  for (const t of tokens) {
    const d = deltaE(rgb, t.rgb);
    if (!best || d < best.d) best = { name: t.name, d };
  }
  return best;
}

/** Runtime CSS-color drift: literal colors used outside token declarations, vs the CSS's own tokens. */
export async function cssColorDrift(url: string): Promise<CssDriftResult> {
  const base: CssDriftResult = {
    ok: false,
    url,
    sheets: 0,
    cssBytes: 0,
    tokensFound: 0,
    usedColors: 0,
    replace: [],
    near: [],
    orphan: [],
    translucent: [],
  };
  try {
    const { css, sheets } = await fetchPageCss(url);
    if (!css.trim()) return { ...base, error: "No CSS found (inline or linked) on that page." };

    const tokens = extractCssTokens(css);
    // Strip custom-property declarations so only *hardcoded usages* remain.
    const usageCss = css.replace(/--[\w-]+\s*:\s*[^;}]+;?/g, "");
    const used = (analyze(usageCss).values.colors.unique ?? {}) as Record<string, number>;

    const res: CssDriftResult = {
      ...base,
      ok: true,
      sheets,
      cssBytes: css.length,
      tokensFound: tokens.length,
    };
    for (const [color, count] of Object.entries(used)) {
      if (!COLOR_DECL.test(color)) continue;
      const rgb = parseColor(color);
      if (!rgb) continue;
      res.usedColors++;
      const n = tokens.length ? nearest(tokens, rgb) : null;
      const item: CssDriftItem = {
        color,
        count,
        token: n?.name ?? null,
        delta: n ? Math.round(n.d * 10) / 10 : 999,
        fix: null,
      };
      if (hasAlpha(color)) res.translucent.push(item);
      else if (n && n.d <= EXACT) {
        item.fix = `var(--${n.name})`;
        res.replace.push(item);
      } else if (n && n.d <= NEAR) res.near.push(item);
      else res.orphan.push(item);
    }
    return res;
  } catch (e) {
    return { ...base, error: e instanceof Error ? e.message : String(e) };
  }
}
