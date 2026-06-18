export type ScoreKey = "performance" | "accessibility" | "bestPractices" | "seo";

export type AuditScore = {
  key: ScoreKey;
  label: string;
  value: number;
  delta: string;
};

export type CoreVital = {
  label: string;
  value: string;
  status: "Good" | "Needs work" | "Poor";
};

export type OpportunityResource = {
  url: string;
  detail?: string;
};

export type Opportunity = {
  title: string;
  priority: "High" | "Medium" | "Low";
  savings: string;
  affectedResources: number;
  fix: string;
  /** The actual offending resources (URLs) from the audit — used to make AI output specific. */
  resources: OpportunityResource[];
};

export type TimelinePoint = {
  label: string;
  value: number;
};

export type AuditStrategy = "mobile" | "desktop";

/** Stable UI model produced by the adapter — components only ever see this. */
export type AuditReport = {
  url: string;
  strategy: AuditStrategy;
  fetchedAt: string;
  source: "live" | "stub";
  scores: AuditScore[];
  vitals: CoreVital[];
  opportunities: Opportunity[];
  timeline: TimelinePoint[];
};
