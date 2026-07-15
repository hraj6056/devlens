import type { Finding } from "./lib/scan";
import type { ContrastPair } from "./lib/contrast";

export type Fix = { oldText: string; newText: string; display: string };
export type AppliedFix = { file: string; line: number; before: string; after: string };

export type DriftFinding = Finding & {
  near: { name: string; mode: "light" | "dark"; d: number } | null;
  translucent?: boolean;
  fix?: Fix | null;
};

export type Buckets = {
  replace: DriftFinding[];
  near: DriftFinding[];
  orphan: DriftFinding[];
  info: DriftFinding[];
  translucent: DriftFinding[];
};

export type DesignSystemReport = {
  ok: boolean;
  error?: string;
  /** Running on a hosted serverless deploy — no repo to statically scan; use the runtime panel. */
  hosted?: boolean;
  tokenSourceRel: string;
  tokenCount: number;
  tokens: string[];
  roles: { foregrounds: string[]; backgrounds: string[] };
  contrast: { failures: ContrastPair[]; modes: { light: ContrastPair[]; dark: ContrastPair[] } };
  drift: Buckets;
  gate: { pass: boolean; contrastErrors: number; colorErrors: number };
  scannedFiles: number;
};
