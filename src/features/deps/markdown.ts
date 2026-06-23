import { agentPreamble } from "@/src/lib/report-export";
import type { DepScanReport } from "./types";

/** Serialize a dependency vulnerability scan to agent-usable Markdown. */
// devlens-disable thread-offload — bounded one-shot: serializes small report arrays on export.
export function depScanToMarkdown(report: DepScanReport): string {
  const lines: string[] = [agentPreamble("Dependency vulnerability scan")];

  lines.push("## Summary");
  lines.push(`- Dependencies scanned: ${report.total}`);
  lines.push(`- Vulnerable: ${report.vulnerable.length} · Clean: ${report.cleanCount}`);
  lines.push(`- Worst severity: ${report.worst}`, "");
  lines.push("Source: OSV.dev (open-source vulnerability database).", "");

  if (report.alternatives.length) {
    lines.push("## Lighter alternatives");
    for (const a of report.alternatives) lines.push(`- \`${a.name}\` → ${a.to} — ${a.note}`);
    lines.push("");
  }

  if (report.vulnerable.length === 0) {
    lines.push("No known vulnerabilities found. ✅");
    return lines.join("\n");
  }

  for (const f of report.vulnerable) {
    lines.push(`## ${f.name}@${f.version}`);
    for (const v of f.vulns) {
      lines.push(`- **[${v.severity}] ${v.id}** — ${v.summary}`);
      lines.push(`  - Fix: ${v.fixedIn ? `upgrade to ${v.fixedIn}` : "no fixed version reported"}`);
      lines.push(`  - Ref: ${v.url}`);
    }
    lines.push("");
  }

  return lines.join("\n");
}
