import { agentPreamble } from "@/src/lib/report-export";
import type { RuntimeAuditPayload } from "@devlens/schema/runtime";

const kb = (b: number) => `${Math.round(b / 1024)} KB`;

/** Serialize a runtime audit (a11y + coverage) to agent-usable Markdown. */
// devlens-disable thread-offload — bounded one-shot: serializes small report arrays on export.
export function runtimeAuditToMarkdown(r: RuntimeAuditPayload): string {
  const lines: string[] = [agentPreamble("Runtime audit (a11y + coverage)", r.url)];

  lines.push("## Summary");
  lines.push(
    `- Accessibility violations: ${r.accessibility.violations.length} (${r.accessibility.passes} passes)`,
  );
  lines.push(`- Unused code: ${kb(r.totalUnusedBytes)} of ${kb(r.totalBytes)}`);
  lines.push(`- JS heap used: ${kb(r.heap.jsHeapUsed)}`, "");

  if (r.accessibility.violations.length) {
    lines.push("## Accessibility violations");
    for (const v of r.accessibility.violations) {
      lines.push(`### [${v.impact ?? "n/a"}] ${v.id} — ${v.count} node(s)`);
      lines.push(v.help);
      for (const s of v.selectors) lines.push(`- \`${s}\``);
      lines.push(`Ref: ${v.helpUrl}`, "");
    }
  }

  if (r.coverage.length) {
    lines.push("## Unused code by file (real coverage)");
    lines.push("| File | Unused | Total | Unused % |", "| --- | --- | --- | --- |");
    for (const c of r.coverage)
      lines.push(`| ${c.url} | ${kb(c.unusedBytes)} | ${kb(c.totalBytes)} | ${c.unusedPct}% |`);
    lines.push("");
  }

  return lines.join("\n");
}
