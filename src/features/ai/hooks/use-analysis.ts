"use client";

import { useQuery } from "@tanstack/react-query";
import { generateStructured } from "@/src/lib/gemini-browser";
import { useKeysStore } from "@/src/features/settings/store";
import type { AuditReport } from "@/src/features/audit/types";
import { buildStubAnalysis } from "../data";
import { buildAnalysisPrompt } from "../prompt";
import { aiAnalysisModelSchema } from "../schema";
import type { AiAnalysis } from "../types";

/**
 * Cached AI analysis for a report. Calls Gemini directly with the user's key
 * (BYOK) when present; otherwise returns a deterministic stub.
 */
export function useAnalysis(report: AuditReport | null) {
  const geminiKey = useKeysStore((state) => state.geminiKey);

  return useQuery({
    queryKey: ["analysis", report?.url, report?.fetchedAt, geminiKey ? "live" : "stub"],
    queryFn: async (): Promise<AiAnalysis> => {
      const target = report as AuditReport;
      const key = geminiKey.trim();
      if (!key) return buildStubAnalysis(target);
      const model = await generateStructured(buildAnalysisPrompt(target), aiAnalysisModelSchema, key);
      return { source: "live", ...model };
    },
    enabled: Boolean(report),
    staleTime: Infinity,
    gcTime: Infinity,
    retry: false,
  });
}
