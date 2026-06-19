import { formatBytes } from "./analyzer";
import type { MemoryReport } from "./types";

/**
 * Build a Gemini prompt from a heap-snapshot report. Feeds the actual numbers,
 * heaviest retainers, and heuristic findings so the model gives concrete,
 * report-specific guidance — not generic memory advice.
 */
export function buildMemoryPrompt(report: MemoryReport): string {
  const types = report.heaviestTypes
    .map((t) => `  - ${t.name}: ${formatBytes(t.bytes)} across ${t.count} nodes`)
    .join("\n");
  const ctors = report.heaviestConstructors
    .map((c) => `  - ${c.name}: ${formatBytes(c.bytes)} across ${c.count} instances`)
    .join("\n");
  const dups = report.duplicateStrings.length
    ? report.duplicateStrings.map((s) => `  - "${s.name}" ×${s.count} (${formatBytes(s.bytes)})`).join("\n")
    : "  (none)";

  return [
    "ROLE: You are a senior frontend performance engineer reading a Chrome heap snapshot summary for a developer who wants concrete, actionable guidance — not generic memory tips.",
    "",
    "HEAP SUMMARY:",
    `- Total self size: ${formatBytes(report.totalBytes)} across ${report.nodeCount} objects.`,
    `- Detached DOM nodes: ${report.detachedNodeCount} (${formatBytes(report.detachedBytes)}).`,
    "- Heaviest node types (self size):",
    types,
    "- Heaviest object constructors:",
    ctors,
    "- Duplicated strings:",
    dups,
    "- Heuristic findings already computed:",
    report.suspectedLeaks.map((f) => `  - ${f}`).join("\n"),
    "",
    "INSTRUCTIONS:",
    "- Reference the SPECIFIC numbers/constructors above. Explain what they imply in plain English.",
    "- Distinguish unavoidable overhead (native/DOM, compiled JS, framework) from app-controllable memory.",
    "- For detached DOM nodes or growing constructors, give the concrete React/JS cause (uncleaned effect, listener, closure capture, cache without eviction) and the fix.",
    "- Be honest if the heap looks healthy.",
    "",
    "Return ONLY JSON (no markdown, no prose outside JSON) matching:",
    "{",
    '  "verdict": "Healthy" | "Minor concerns" | "Leak likely",',
    '  "summary": string (2-3 sentences in plain English),',
    '  "insights": [{ "title": string, "severity": "High"|"Medium"|"Low", "detail": string (cite the numbers), "fix": string (a concrete change) }]',
    "}",
    "Prefer 2-5 insights, most important first.",
  ].join("\n");
}
