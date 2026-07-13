import fs from "node:fs";
import { parseColor, deltaE, type Rgb } from "./color";

export type Token = { name: string; mode: "light" | "dark"; raw: string; rgb: Rgb };
export type TokenModel = {
  list: Token[];
  byMode: { light: Record<string, Rgb>; dark: Record<string, Rgb> };
  names: string[];
};

/** Extract color tokens from a Tailwind v4 stylesheet (@theme + :root/.dark). */
export function extractTokens(cssPath: string): TokenModel {
  const css = fs.readFileSync(cssPath, "utf8");

  const colorMap: Record<string, string> = {};
  for (const m of css.matchAll(/--color-([\w-]+):\s*var\(--([\w-]+)\)/g)) colorMap[m[1]] = m[2];

  const scopeVals = (scopeRe: string): Record<string, string> => {
    const block = new RegExp(`${scopeRe}\\s*\\{([^}]*)\\}`).exec(css);
    const vals: Record<string, string> = {};
    if (block) {
      const re = /--([\w-]+):\s*(#[0-9a-fA-F]{3,8}|rgba?\([^)]+\)|hsla?\([^)]+\))/g;
      for (const m of block[1].matchAll(re)) vals[m[1]] = m[2];
    }
    return vals;
  };
  const rawByMode = { light: scopeVals(":root"), dark: scopeVals("\\.dark") };

  const list: Token[] = [];
  const byMode: TokenModel["byMode"] = { light: {}, dark: {} };
  for (const [name, ref] of Object.entries(colorMap)) {
    for (const mode of ["light", "dark"] as const) {
      const raw = rawByMode[mode][ref];
      const rgb = raw ? parseColor(raw) : null;
      if (rgb) {
        list.push({ name, mode, raw, rgb });
        byMode[mode][name] = rgb;
      }
    }
  }
  return { list, byMode, names: [...new Set(list.map((t) => t.name))] };
}

export type Pair = { fg: string; bg: string };

// Generic text tokens that legitimately sit on any neutral surface.
const NEUTRAL_TEXT = /^(foreground|fg|ink|text|body|muted|mutedfg|muted-foreground|faint)$/;
// Neutral surfaces that body text is placed on. Excludes UI-fill / hover overlays and
// strong accent surfaces (those are only valid under their own *-foreground token).
const NEUTRAL_SURFACE = /^(background|bg|surface|card|popover|canvas|base|panel|secondary)$/;
// Strong colors used as text/links/buttons on neutral surfaces.
const LINK_TEXT = /^(accent|primary|link)$/;

/**
 * Derive the *semantic* fg×bg token pairs to contrast-check — not a naive cross-product.
 * 1. `X-foreground` / `X-fg` pairs only with its base `X` (that's what the convention encodes).
 * 2. Neutral text tokens pair with neutral surfaces.
 * 3. Accent/primary (links/buttons) pair with neutral surfaces.
 */
export function derivePairs(names: string[]): Pair[] {
  const set = new Set(names);
  const pairs = new Map<string, Pair>();
  const add = (fg: string, bg: string) => {
    if (fg !== bg && set.has(fg) && set.has(bg)) pairs.set(`${fg}|${bg}`, { fg, bg });
  };

  for (const n of names) {
    const m = /^(.+)-(foreground|fg)$/.exec(n);
    if (m) add(n, m[1]);
  }
  const surfaces = names.filter((n) => NEUTRAL_SURFACE.test(n));
  for (const t of names.filter((n) => NEUTRAL_TEXT.test(n))) for (const s of surfaces) add(t, s);
  for (const t of names.filter((n) => LINK_TEXT.test(n))) for (const s of surfaces) add(t, s);

  return [...pairs.values()];
}

export function nearestToken(list: Token[], rgb: Rgb): (Token & { d: number }) | null {
  let best: (Token & { d: number }) | null = null;
  for (const t of list) {
    const d = deltaE(rgb, t.rgb);
    if (!best || d < best.d) best = { ...t, d };
  }
  return best;
}
