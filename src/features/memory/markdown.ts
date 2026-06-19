import { agentPreamble } from "@/src/lib/report-export";
import { formatBytes } from "./analyzer";
import type { MemoryAiResult } from "./ai-schema";
import type { MemoryReport } from "./types";

/** Serialize a heap-snapshot report (+ optional Gemini explanation) to agent-usable Markdown. */
export function memoryReportToMarkdown(
  report: MemoryReport,
  opts?: { target?: string; ai?: MemoryAiResult | null },
): string {
  const lines: string[] = [agentPreamble("Memory snapshot", opts?.target)];

  lines.push("## Overview");
  lines.push(`- Total self size: ${formatBytes(report.totalBytes)}`);
  lines.push(`- Objects: ${report.nodeCount.toLocaleString()}`);
  lines.push(`- Detached DOM nodes: ${report.detachedNodeCount} (${formatBytes(report.detachedBytes)})`);
  lines.push("");

  lines.push("## Findings");
  for (const f of report.suspectedLeaks) lines.push(`- ${f}`);
  lines.push("");

  lines.push("## Heaviest types (self size)");
  lines.push("| Type | Count | Size |");
  lines.push("| --- | --- | --- |");
  for (const t of report.heaviestTypes) lines.push(`| ${t.name} | ${t.count} | ${formatBytes(t.bytes)} |`);
  lines.push("");

  lines.push("## Heaviest constructors");
  lines.push("| Constructor | Instances | Size |");
  lines.push("| --- | --- | --- |");
  for (const c of report.heaviestConstructors)
    lines.push(`| ${c.name} | ${c.count} | ${formatBytes(c.bytes)} |`);
  lines.push("");

  if (report.duplicateStrings.length) {
    lines.push("## Duplicated strings");
    for (const s of report.duplicateStrings)
      lines.push(`- \`${s.name}\` ×${s.count} (${formatBytes(s.bytes)})`);
    lines.push("");
  }

  if (opts?.ai) {
    lines.push(`## AI explanation — verdict: ${opts.ai.verdict}`);
    lines.push(opts.ai.summary, "");
    for (const it of opts.ai.insights) {
      lines.push(`### [${it.severity}] ${it.title}`);
      lines.push(it.detail);
      lines.push(`**Fix:** ${it.fix}`, "");
    }
  }

  return lines.join("\n");
}
