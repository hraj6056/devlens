import { agentPreamble } from "@/src/lib/report-export";
import type { ReviewFile, ReviewResult } from "./types";

/** Serialize a multi-file React code review to agent-usable Markdown. */
export function reviewToMarkdown(result: ReviewResult, originals?: ReviewFile[]): string {
  const lines: string[] = [agentPreamble("React code review")];

  lines.push(`**Score:** ${result.score}/100`, "", result.summary, "");

  if (result.findings.length) {
    lines.push("## Findings");
    for (const f of result.findings) {
      lines.push(`### [${f.severity}] ${f.category} — \`${f.file}\``);
      lines.push(`**Issue:** ${f.issue}`);
      lines.push(`**Suggestion:** ${f.suggestion}`, "");
    }
  }

  lines.push("## Improved files");
  for (const f of result.files) {
    lines.push(`### ${f.name}`, "```tsx", f.improvedCode, "```", "");
  }

  if (originals?.length) {
    lines.push("## Original files");
    for (const f of originals) {
      lines.push(`### ${f.name}`, "```tsx", f.code, "```", "");
    }
  }

  lines.push("## Why it's better", result.explanation, "");

  return lines.join("\n");
}
