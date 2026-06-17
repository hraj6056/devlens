import { z } from "zod";
import { auditReportSchema } from "@/src/features/audit/schema";

const severitySchema = z.enum(["High", "Medium", "Low"]);

/** Request body for POST /api/analyze. */
export const analyzeRequestSchema = z.object({
  report: auditReportSchema,
});
export type AnalyzeRequest = z.infer<typeof analyzeRequestSchema>;

/**
 * AI analysis output. Used to validate the model's JSON response so a
 * malformed/hallucinated shape never reaches the UI. `source` is added
 * by the service, so the model's response omits it.
 */
export const aiAnalysisModelSchema = z.object({
  summary: z.string(),
  topProblems: z.array(
    z.object({
      title: z.string(),
      detail: z.string(),
      severity: severitySchema,
    }),
  ),
  rootCauses: z.array(z.string()),
  businessImpact: z.string(),
  codeExamples: z.array(
    z.object({
      title: z.string(),
      language: z.string(),
      code: z.string(),
    }),
  ),
  estimatedImprovements: z.string(),
  priorityMatrix: z.array(
    z.object({
      action: z.string(),
      impact: severitySchema,
      effort: severitySchema,
    }),
  ),
});
export type AiAnalysisModel = z.infer<typeof aiAnalysisModelSchema>;
