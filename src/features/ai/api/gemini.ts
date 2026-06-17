import "server-only";

import { GeminiError, generateStructured, isGeminiConfigured } from "@/src/lib/gemini";
import type { AuditReport } from "@/src/features/audit/types";
import { buildStubAnalysis } from "../data";
import { buildAnalysisPrompt } from "../prompt";
import { aiAnalysisModelSchema } from "../schema";
import type { AiAnalysis } from "../types";

/** Re-exported so existing route code keeps a stable error type. */
export { GeminiError as AnalysisError };

/**
 * Analyze a normalized audit report with Gemini.
 * Falls back to a deterministic stub analysis when no API key is set.
 */
export async function analyzeReport(report: AuditReport): Promise<AiAnalysis> {
  if (!isGeminiConfigured()) {
    return buildStubAnalysis(report);
  }
  const model = await generateStructured(buildAnalysisPrompt(report), aiAnalysisModelSchema);
  return { source: "live", ...model };
}
