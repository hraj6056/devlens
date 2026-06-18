export type Severity = "High" | "Medium" | "Low";

export type AiCode = {
  language: string;
  /** Real, copy-pasteable snippet that applies the fix. */
  snippet: string;
};

/**
 * One self-contained insight card: what's wrong, why, the fix action, and an
 * optional inline code patch — plus impact/effort/gain for prioritization.
 * Each card stands alone so the UI can render it as a fix-action card with an
 * expandable drawer (detail + root cause + code) instead of disjoint lists.
 */
export type AiInsight = {
  /** Short label of the area, e.g. "LCP", "Bundle", "Images", "Caching". */
  category: string;
  title: string;
  severity: Severity;
  /** What's wrong — cites the specific resource/file. */
  detail: string;
  /** Why it happens — concrete technical root cause. */
  rootCause: string;
  /** The fix as an imperative action, e.g. "Serve hero.png via next/image". */
  fix: string;
  /** Optional inline patch that implements the fix. */
  code?: AiCode;
  impact: Severity;
  effort: Severity;
  /** Expected metric win, e.g. "LCP -1.2s" or "−240 KB JS". */
  metricGain: string;
};

/** Structured AI analysis of an audit report — stable UI model. */
export type AiAnalysis = {
  source: "live" | "stub";
  summary: string;
  businessImpact: string;
  estimatedImprovements: string;
  insights: AiInsight[];
};
