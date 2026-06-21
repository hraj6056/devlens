export type DepSeverity = "CRITICAL" | "HIGH" | "MODERATE" | "LOW" | "UNKNOWN";

export type Dep = { name: string; version: string };

export type Vuln = {
  id: string;
  severity: DepSeverity;
  summary: string;
  /** First patched version, if OSV reports one. */
  fixedIn?: string;
  url: string;
};

export type DepFinding = {
  name: string;
  version: string;
  vulns: Vuln[];
};

/** Result of scanning a package.json's dependencies against OSV.dev. */
export type DepScanReport = {
  total: number;
  cleanCount: number;
  vulnerable: DepFinding[];
  /** Worst severity seen, for the headline. */
  worst: DepSeverity;
  /** Curated lighter-alternative suggestions (no network). */
  alternatives: import("./alternatives").AltSuggestion[];
};
