import { z } from "zod";

/** Project-scoped architectural analysis (devlens analyze). Written to
 *  .devlens/history/analysis_latest.json; Studio UI hydrates it. Versioned. */
export const ANALYSIS_SCHEMA_VERSION = 1;

export const analysisInsightSchema = z.object({
  id: z.string(), // e.g. "XR-01"
  kind: z.enum(["dynamic-import", "thread-offload"]),
  file: z.string(),
  line: z.number().int().positive(),
  symbol: z.string().optional(), // component / function / import source
  message: z.string(),
  action: z.string(),
  snippet: z.string().optional(), // offending source slice (UI context)
  boilerplate: z.string().optional(), // copy-paste fix (e.g. Comlink worker)
});
export type AnalysisInsight = z.infer<typeof analysisInsightSchema>;

/** A heavy dependency's import chain from a route to its first "use client" boundary
 *  (devlens trace). lazy = reached only via dynamic import() (separate chunk). */
export const clientBoundaryTraceSchema = z.object({
  route: z.string(),
  dep: z.string(),
  chain: z.array(z.string()),
  firstClientBoundary: z.string().nullable(),
  lazy: z.boolean(),
});
export type ClientBoundaryTrace = z.infer<typeof clientBoundaryTraceSchema>;

export const analysisReportSchema = z.object({
  schemaVersion: z.literal(ANALYSIS_SCHEMA_VERSION),
  ts: z.string(),
  root: z.string(),
  filesScanned: z.number(),
  insights: z.array(analysisInsightSchema),
  /** Heavy-dep import-chain traces (devlens trace). Present when computed. */
  clientBoundaries: z.array(clientBoundaryTraceSchema).optional(),
});
export type AnalysisReport = z.infer<typeof analysisReportSchema>;
