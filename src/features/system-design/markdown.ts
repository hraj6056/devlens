import { agentPreamble } from "@/src/lib/report-export";
import type { SystemDesign } from "./types";

const list = (title: string, items: string[]) =>
  items.length ? [`## ${title}`, ...items.map((i) => `- ${i}`), ""] : [];

/** Serialize a frontend system design to agent-usable Markdown. */
export function systemDesignToMarkdown(design: SystemDesign): string {
  const lines: string[] = [agentPreamble("Frontend system design", design.system)];

  lines.push("## Architecture", design.architecture, "");
  lines.push("## Diagram", "```mermaid", design.diagram, "```", "");
  lines.push(...list("Routing", design.routing));
  lines.push(...list("Caching", design.caching));
  lines.push(...list("Prefetching", design.prefetching));
  lines.push(...list("Pagination", design.pagination));
  lines.push(...list("Error boundaries", design.errorBoundaries));
  lines.push(...list("Lazy loading", design.lazyLoading));
  lines.push("## Folder structure", "```", design.folderStructure, "```", "");
  lines.push("## Data flow", design.dataFlow, "");

  if (design.tradeoffs.length) {
    lines.push("## Tradeoffs");
    for (const t of design.tradeoffs) lines.push(`- **${t.choice}** — ${t.tradeoff}`);
    lines.push("");
  }

  return lines.join("\n");
}
