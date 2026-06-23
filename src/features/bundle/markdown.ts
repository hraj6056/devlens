import { agentPreamble } from "@/src/lib/report-export";
import { formatBytes } from "@devlens/bundle";
import type { BundleReport } from "@devlens/bundle";

/** Serialize a bundle report to agent-usable Markdown. */
// devlens-disable thread-offload — bounded one-shot: serializes small report arrays on export.
export function bundleReportToMarkdown(report: BundleReport, fileName?: string): string {
  const lines: string[] = [agentPreamble("Bundle analysis", fileName)];

  lines.push("## Overview");
  lines.push(`- Total assets: ${formatBytes(report.totalBytes)} (${report.assetCount} files)`);
  lines.push(`- Initial chunks: ${formatBytes(report.initialBytes)}`);
  lines.push(`- Async chunks: ${report.asyncChunkCount}`);
  lines.push(`- Vendor code: ${formatBytes(report.vendorBytes)} · App code: ${formatBytes(report.appBytes)}`);
  lines.push(`- Modules: ${report.moduleCount}`, "");

  lines.push("## Suggestions");
  for (const s of report.suggestions) lines.push(`- ${s}`);
  lines.push("");

  if (report.duplicatePackages.length) {
    lines.push("## Duplicate packages");
    for (const d of report.duplicatePackages) {
      lines.push(`- **${d.name}** — ${d.copies} copies`);
      for (const loc of d.locations) lines.push(`  - \`${loc}\``);
    }
    lines.push("");
  }

  lines.push("## Largest assets");
  for (const a of report.largestAssets) lines.push(`- \`${a.name}\` — ${formatBytes(a.bytes)}`);
  lines.push("");
  lines.push("## Largest modules");
  for (const m of report.largestModules) lines.push(`- \`${m.name}\` — ${formatBytes(m.bytes)}`);
  lines.push("");

  return lines.join("\n");
}
