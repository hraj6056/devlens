import { z } from "zod";

const severitySchema = z.enum(["High", "Medium", "Low"]);

/**
 * AI analysis output. Used to validate the model's JSON response so a
 * malformed/hallucinated shape never reaches the UI. `source` is added
 * by the service, so the model's response omits it.
 */
export const aiAnalysisModelSchema = z.object({
  summary: z.string(),
  businessImpact: z.string(),
  estimatedImprovements: z.string(),
  insights: z.array(
    z.object({
      category: z.string(),
      title: z.string(),
      severity: severitySchema,
      detail: z.string(),
      rootCause: z.string(),
      fix: z.string(),
      code: z
        .object({
          language: z.string(),
          snippet: z.string(),
        })
        .optional(),
      impact: severitySchema,
      effort: severitySchema,
      metricGain: z.string(),
    }),
  ),
});
export type AiAnalysisModel = z.infer<typeof aiAnalysisModelSchema>;
