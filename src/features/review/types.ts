export type ReviewSeverity = "High" | "Medium" | "Low";

export type ReviewCategory =
  | "Re-renders"
  | "Memoization"
  | "State placement"
  | "Effects"
  | "Dependencies"
  | "Performance"
  | "Accessibility"
  | "Maintainability"
  | "Architecture";

/** One source file submitted for review. */
export type ReviewFile = {
  name: string;
  code: string;
};

export type ReviewFinding = {
  /** Which submitted file this finding is about (matches a ReviewFile.name). */
  file: string;
  category: ReviewCategory;
  severity: ReviewSeverity;
  issue: string;
  suggestion: string;
};

/** Per-file rewrite the model proposes. */
export type ReviewImprovedFile = {
  name: string;
  improvedCode: string;
};

/** Structured multi-file React code review — stable UI model. */
export type ReviewResult = {
  source: "live" | "stub";
  score: number;
  summary: string;
  findings: ReviewFinding[];
  files: ReviewImprovedFile[];
  explanation: string;
};
