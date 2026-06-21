import { analyze } from "@projectwallace/css-analyzer";
import { z } from "zod";
import { auditUrlSchema } from "@/src/features/audit/schema";

export const runtime = "nodejs";
export const maxDuration = 30;
export const dynamic = "force-dynamic";

const bodySchema = z.object({ url: auditUrlSchema });

const MAX_SHEETS = 20;
const MAX_TOTAL = 4 * 1024 * 1024; // 4 MB of CSS is plenty

/** Collect inline <style> + linked stylesheet hrefs from page HTML. */
function extractCss(html: string, base: string): { inline: string; links: string[] } {
  const inline = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]).join("\n");
  const links: string[] = [];
  for (const m of html.matchAll(/<link\b[^>]*>/gi)) {
    const tag = m[0];
    if (!/rel=["']?stylesheet/i.test(tag)) continue;
    const href = tag.match(/href=["']([^"']+)["']/i)?.[1];
    if (!href) continue;
    try {
      links.push(new URL(href, base).href);
    } catch {
      /* skip bad href */
    }
  }
  return { inline, links: links.slice(0, MAX_SHEETS) };
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: parsed.error.issues[0]?.message ?? "Invalid URL." }, { status: 400 });
  }
  const url = parsed.data.url;

  try {
    const pageRes = await fetch(url, { signal: AbortSignal.timeout(15_000), redirect: "follow" });
    if (!pageRes.ok)
      return Response.json({ error: `Could not fetch the page (${pageRes.status}).` }, { status: 502 });
    const html = await pageRes.text();
    const { inline, links } = extractCss(html, url);

    let css = inline;
    for (const href of links) {
      if (css.length >= MAX_TOTAL) break;
      try {
        const r = await fetch(href, { signal: AbortSignal.timeout(10_000) });
        if (r.ok) css += "\n" + (await r.text());
      } catch {
        /* skip unreachable sheet */
      }
    }
    if (css.trim().length === 0) {
      return Response.json({ error: "No CSS found (inline or linked) on that page." }, { status: 404 });
    }

    // Read just the fields we surface (the analyzer's full type is huge).
    type CssStats = {
      rules?: { total?: number };
      selectors?: { total?: number; specificity?: { max?: number[] } };
      declarations?: { total?: number; importants?: { total?: number } };
      values?: { colors?: { totalUnique?: number; unique?: { total?: number } } };
      atrules?: { mediaQueries?: { total?: number } };
    };
    const a = analyze(css) as unknown as CssStats;
    const spec = a.selectors?.specificity?.max ?? [0, 0, 0];

    return Response.json({
      url,
      sheets: links.length,
      cssBytes: css.length,
      rules: a.rules?.total ?? 0,
      selectors: a.selectors?.total ?? 0,
      declarations: a.declarations?.total ?? 0,
      importants: a.declarations?.importants?.total ?? 0,
      uniqueColors: a.values?.colors?.totalUnique ?? a.values?.colors?.unique?.total ?? 0,
      mediaQueries: a.atrules?.mediaQueries?.total ?? 0,
      maxSpecificity: `${spec[0] ?? 0},${spec[1] ?? 0},${spec[2] ?? 0}`,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "CSS analysis failed.";
    return Response.json({ error: message }, { status: 502 });
  }
}
