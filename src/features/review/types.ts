export type ReviewSeverity = "High" | "Medium" | "Low";

export type ReviewCategory =
  | "Re-renders"
  | "Memoization"
  | "State placement"
  | "Effects"
  | "Dependencies"
  | "Performance"
  | "Accessibility"
  | "Maintainability";

export type ReviewFinding = {
  category: ReviewCategory;
  severity: ReviewSeverity;
  issue: string;
  suggestion: string;
};

/** Structured React code review — stable UI model. */
export type ReviewResult = {
  source: "live" | "stub";
  score: number;
  summary: string;
  findings: ReviewFinding[];
  improvedCode: string;
  explanation: string;
};
