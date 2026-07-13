import type { Finding } from "./lib/scan";
import type { ContrastPair } from "./lib/contrast";

export type DriftFinding = Finding & {
  near: { name: string; mode: "light" | "dark"; d: number } | null;
};

export type Buckets = {
  replace: DriftFinding[];
  near: DriftFinding[];
  orphan: DriftFinding[];
  info: DriftFinding[];
};

export type DesignSystemReport = {
  ok: boolean;
  error?: string;
  tokenSourceRel: string;
  tokenCount: number;
  tokens: string[];
  roles: { foregrounds: string[]; backgrounds: string[] };
  contrast: { failures: ContrastPair[]; modes: { light: ContrastPair[]; dark: ContrastPair[] } };
  drift: Buckets;
  gate: { pass: boolean; contrastErrors: number; colorErrors: number };
  scannedFiles: number;
};
