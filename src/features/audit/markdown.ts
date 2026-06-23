import type { CruxReport } from "@/src/features/crux/types";
import { agentPreamble } from "@/src/lib/report-export";
import type { AuditReport } from "./types";

/** Serialize an audit report (+ optional CrUX field data) to agent-usable Markdown. */
// devlens-disable thread-offload — bounded one-shot: serializes small report arrays on export.
export function auditReportToMarkdown(report: AuditReport, crux?: CruxReport | null): string {
  const lines: string[] = [agentPreamble("Performance audit", report.url)];

  lines.push(`Strategy: ${report.strategy} · Source: ${report.source}`, "");

  if (crux) {
    lines.push(`## Field data (real users · CrUX · ${crux.scope === "url" ? "this URL" : "origin"})`);
    lines.push("| Metric | p75 | Rating |", "| --- | --- | --- |");
    for (const m of crux.metrics) lines.push(`| ${m.label} | ${m.display} | ${m.rating} |`);
    lines.push("");
  }

  lines.push("## Scores");
  lines.push("| Category | Score |", "| --- | --- |");
  for (const s of report.scores) lines.push(`| ${s.label} | ${s.value}/100 |`);
  lines.push("");

  lines.push("## Core Web Vitals");
  lines.push("| Metric | Value | Status |", "| --- | --- | --- |");
  for (const v of report.vitals) lines.push(`| ${v.label} | ${v.value} | ${v.status} |`);
  lines.push("");

  if (report.opportunities.length) {
    lines.push("## Optimization opportunities");
    for (const o of report.opportunities) {
      lines.push(`### [${o.priority}] ${o.title} — saves ${o.savings}`);
      if (o.fix) lines.push(o.fix);
      for (const r of o.resources) lines.push(`- \`${r.url}\`${r.detail ? ` (${r.detail})` : ""}`);
      lines.push("");
    }
  }

  if (report.diagnostics) {
    const d = report.diagnostics;
    lines.push("## Render-blocking & JS cost");
    lines.push(`- JS execution: ${d.bootupTimeMs} ms`);
    lines.push(`- Main-thread work: ${d.mainThreadWorkMs} ms`);
    lines.push(`- Third-party blocking: ${d.thirdPartyMs} ms`);
    lines.push(`- Unused JS: ${Math.round(d.unusedJsBytes / 1024)} KB`);
    lines.push(`- Legacy JS: ${Math.round(d.legacyJsBytes / 1024)} KB`);
    for (const r of d.renderBlocking) lines.push(`- Render-blocking: \`${r.url}\` (+${r.wastedMs} ms)`);
    lines.push("");
  }

  return lines.join("\n");
}
