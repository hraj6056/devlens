import type { ReviewResult } from "./types";

/**
 * Deterministic stub review, used when no GEMINI_API_KEY is set. It can't
 * truly analyze arbitrary code, so it returns generic guidance and echoes
 * the input as the "improved" code.
 */
export function buildStubReview(code: string): ReviewResult {
  return {
    source: "stub",
    score: 75,
    summary:
      "Stub review (no GEMINI_API_KEY set). Add a key for a real analysis. General React guidance is shown below.",
    findings: [
      {
        category: "Dependencies",
        severity: "Medium",
        issue: "Effect dependency arrays may be incomplete.",
        suggestion: "Include every reactive value used inside the effect; don't suppress the lint rule.",
      },
      {
        category: "Memoization",
        severity: "Low",
        issue: "Memoization may be applied preemptively or missing where it helps.",
        suggestion: "Measure first; memoize props passed to memoized children, not everything.",
      },
      {
        category: "Accessibility",
        severity: "Medium",
        issue: "Interactive elements may lack accessible names.",
        suggestion: "Use semantic elements and label icon-only controls.",
      },
    ],
    improvedCode: code,
    explanation: "Provide a GEMINI_API_KEY to get a rewritten component and a specific explanation.",
  };
}
