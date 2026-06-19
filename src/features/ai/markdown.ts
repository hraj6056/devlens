import { agentPreamble } from "@/src/lib/report-export";
import type { AiAnalysis } from "./types";

/** Serialize an AI analysis to agent-usable Markdown. */
export function aiAnalysisToMarkdown(analysis: AiAnalysis, url?: string): string {
  const lines: string[] = [agentPreamble("AI performance analysis", url)];

  lines.push("## Summary", analysis.summary, "");
  lines.push("## Business impact", analysis.businessImpact, "");
  lines.push("## Estimated improvements", analysis.estimatedImprovements, "");

  lines.push("## Fix-it insights");
  for (const it of analysis.insights) {
    lines.push(`### [${it.severity}] ${it.category} — ${it.title}`);
    lines.push(`- Impact: ${it.impact} · Effort: ${it.effort} · Expected: ${it.metricGain}`);
    lines.push(`**What's wrong:** ${it.detail}`);
    lines.push(`**Root cause:** ${it.rootCause}`);
    lines.push(`**Fix:** ${it.fix}`);
    if (it.code) {
      lines.push("", "```" + it.code.language, it.code.snippet, "```");
    }
    lines.push("");
  }

  return lines.join("\n");
}
