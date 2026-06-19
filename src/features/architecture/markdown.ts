import { agentPreamble } from "@/src/lib/report-export";
import type { ArchitecturePlan } from "./types";

const list = (title: string, items: string[]) =>
  items.length ? [`## ${title}`, ...items.map((i) => `- ${i}`), ""] : [];

/** Serialize an architecture plan to agent-usable Markdown. */
export function architecturePlanToMarkdown(plan: ArchitecturePlan): string {
  const lines: string[] = [agentPreamble("Architecture plan", plan.feature)];

  lines.push(...list("Requirements", plan.requirements));

  lines.push("## Folder structure", "```", plan.folderStructure, "```", "");

  lines.push("## Component graph");
  lines.push("| Node | Kind | Depends on | Description |", "| --- | --- | --- | --- |");
  for (const n of plan.componentTree)
    lines.push(`| ${n.name} | ${n.kind} | ${n.dependsOn.join(", ") || "—"} | ${n.description} |`);
  lines.push("");

  lines.push("## State management", plan.stateManagement, "");
  lines.push(...list("API layer", plan.apiLayer));

  lines.push("## Hooks");
  for (const h of plan.hooks) lines.push(`- \`${h.name}\` — ${h.purpose}`);
  lines.push("");

  lines.push(...list("Types", plan.types));
  lines.push(...list("Testing strategy", plan.testingStrategy));
  lines.push(...list("Performance considerations", plan.performanceConsiderations));

  return lines.join("\n");
}
