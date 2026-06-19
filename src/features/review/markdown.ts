import { agentPreamble } from "@/src/lib/report-export";
import type { ReviewResult } from "./types";

/** Serialize a React code review to agent-usable Markdown. */
export function reviewToMarkdown(result: ReviewResult, original?: string): string {
  const lines: string[] = [agentPreamble("React code review")];

  lines.push(`**Score:** ${result.score}/100`, "", result.summary, "");

  if (result.findings.length) {
    lines.push("## Findings");
    for (const f of result.findings) {
      lines.push(`### [${f.severity}] ${f.category}`);
      lines.push(`**Issue:** ${f.issue}`);
      lines.push(`**Suggestion:** ${f.suggestion}`, "");
    }
  }

  if (original) lines.push("## Original", "```tsx", original, "```", "");
  lines.push("## Improved version", "```tsx", result.improvedCode, "```", "");
  lines.push("## Why it's better", result.explanation, "");

  return lines.join("\n");
}
