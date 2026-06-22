/** Runtime-audit contracts (headless-Chrome a11y + coverage + heap). Shared by the
 *  @devlens/core engine, the audit-runner route, the /audit UI, and @devlens/cli. */

export type AxeImpact = "minor" | "moderate" | "serious" | "critical" | null;

export type AxeViolation = {
  id: string;
  impact: AxeImpact;
  help: string;
  helpUrl: string;
  /** Number of DOM nodes affected. */
  count: number;
  /** A few example offending selectors. */
  selectors: string[];
};

export type CoverageFile = {
  url: string;
  totalBytes: number;
  unusedBytes: number;
  unusedPct: number;
};

/** Ground-truth runtime audit from headless Chrome — a11y + real coverage + heap. */
export type RuntimeAuditPayload = {
  url: string;
  accessibility: { violations: AxeViolation[]; passes: number };
  coverage: CoverageFile[];
  /** Total unused bytes across all coverage files. */
  totalUnusedBytes: number;
  totalBytes: number;
  heap: { jsHeapUsed: number; jsHeapTotal: number };
};
