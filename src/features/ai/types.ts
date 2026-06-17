export type Severity = "High" | "Medium" | "Low";

export type AiProblem = {
  title: string;
  detail: string;
  severity: Severity;
};

export type AiCodeExample = {
  title: string;
  language: string;
  code: string;
};

export type AiPriorityItem = {
  action: string;
  impact: Severity;
  effort: Severity;
};

/** Structured AI analysis of an audit report — stable UI model. */
export type AiAnalysis = {
  source: "live" | "stub";
  summary: string;
  topProblems: AiProblem[];
  rootCauses: string[];
  businessImpact: string;
  codeExamples: AiCodeExample[];
  estimatedImprovements: string;
  priorityMatrix: AiPriorityItem[];
};
