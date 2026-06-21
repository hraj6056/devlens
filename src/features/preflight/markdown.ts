import { agentPreamble } from "@/src/lib/report-export";
import type { CssReport, SecurityReport } from "./use-preflight";

const kb = (b: number) => `${Math.round(b / 1024)} KB`;

/** Serialize a Mozilla Observatory security result to agent-usable Markdown. */
export function securityToMarkdown(r: SecurityReport): string {
  return [
    agentPreamble("Security headers (Mozilla Observatory)", r.host),
    `- Grade: **${r.grade}** (score ${r.score})`,
    `- Tests: ${r.passed}/${r.total} passed, ${r.failed} failed`,
    `- Full report: ${r.detailsUrl}`,
    "",
    "Add missing HTTP security headers (CSP, X-Content-Type-Options, X-Frame-Options, Referrer-Policy, HSTS) to improve the grade.",
  ].join("\n");
}

/** Serialize a CSS complexity report to agent-usable Markdown. */
export function cssToMarkdown(r: CssReport): string {
  return [
    agentPreamble("CSS complexity", r.url),
    `- Stylesheets: ${r.sheets} linked + inline · ${kb(r.cssBytes)}`,
    `- Rules: ${r.rules} · Selectors: ${r.selectors} · Declarations: ${r.declarations}`,
    `- !important: ${r.importants} · Unique colors: ${r.uniqueColors} · Media queries: ${r.mediaQueries}`,
    `- Max specificity: ${r.maxSpecificity}`,
  ].join("\n");
}
