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

export type RenderBlockingResource = {
  url: string;
  /** Milliseconds this resource delayed first paint. */
  wastedMs: number;
};

/**
 * JS/main-thread cost diagnostics pulled from Lighthouse diagnostic audits
 * (not opportunities). Powers the "render-blocking & bootup" view.
 */
export type PerfDiagnostics = {
  renderBlocking: RenderBlockingResource[];
  /** JS execution (parse/compile/eval) time — `bootup-time`. */
  bootupTimeMs: number;
  /** Total main-thread work — `mainthread-work-breakdown`. */
  mainThreadWorkMs: number;
  /** Wasted bytes from unused JS — `unused-javascript`. */
  unusedJsBytes: number;
  /** Wasted bytes from legacy/transpiled JS shipped to modern browsers — `legacy-javascript`. */
  legacyJsBytes: number;
  /** Main-thread time blocked by third-party scripts — `third-party-summary`. */
  thirdPartyMs: number;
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
  /** Optional — present on live audits and regenerated samples. */
  diagnostics?: PerfDiagnostics;
};
