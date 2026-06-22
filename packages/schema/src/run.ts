import { z } from "zod";
import { runtimeAuditPayloadSchema } from "./runtime";

/**
 * Repo-as-DB run record (Pillar 2). `@devlens/cli` writes one JSON file per audit
 * to `.devlens/history/`; the dashboard reads them back (File System Access API)
 * into the metrics trend store. Versioned so older files stay readable.
 */
export const RUN_SCHEMA_VERSION = 1;

export const lighthouseSummarySchema = z.object({
  performance: z.number().min(0).max(100),
  accessibility: z.number().min(0).max(100).optional(),
  bestPractices: z.number().min(0).max(100).optional(),
  seo: z.number().min(0).max(100).optional(),
  lcpMs: z.number().nonnegative().optional(),
  tbtMs: z.number().nonnegative().optional(),
  cls: z.number().nonnegative().optional(),
});
export type LighthouseSummary = z.infer<typeof lighthouseSummarySchema>;

export const devLensRunSchema = z.object({
  schemaVersion: z.literal(RUN_SCHEMA_VERSION),
  ts: z.string(), // ISO timestamp the run was captured
  gitSha: z.string().optional(),
  url: z.string().url(),
  lighthouse: lighthouseSummarySchema.optional(),
  /** Headless-Chrome runtime audit (coverage + a11y + heap) — what @devlens/cli captures. */
  runtime: runtimeAuditPayloadSchema.optional(),
  notes: z.string().optional(),
});
export type DevLensRun = z.infer<typeof devLensRunSchema>;

/** Sortable, FS-safe history filename for a run (colons/dots aren't portable). */
export function runFilename(ts: string): string {
  return `run_${ts.replace(/[:.]/g, "-")}.json`;
}

/** Parse + validate a run file's contents; throws on shape/version mismatch. */
export function parseRun(json: unknown): DevLensRun {
  return devLensRunSchema.parse(json);
}
