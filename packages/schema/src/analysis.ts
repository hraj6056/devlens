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
});
export type AnalysisInsight = z.infer<typeof analysisInsightSchema>;

export const analysisReportSchema = z.object({
  schemaVersion: z.literal(ANALYSIS_SCHEMA_VERSION),
  ts: z.string(),
  root: z.string(),
  filesScanned: z.number(),
  insights: z.array(analysisInsightSchema),
});
export type AnalysisReport = z.infer<typeof analysisReportSchema>;
