"use client";

import { useQuery } from "@tanstack/react-query";
import { generateStructured } from "@/src/lib/gemini-browser";
import { useUsageStore } from "@/src/lib/usage-store";
import { useKeysStore } from "@/src/features/settings/store";
import type { AuditReport } from "@/src/features/audit/types";
import { useAnalysisCache } from "../cache";
import { buildAnalysisPrompt } from "../prompt";
import type { AiAnalysis } from "../types";

/**
 * AI analysis for a report — explicit, cached, and token-frugal.
 * - Never auto-runs (enabled: false); the user triggers it.
 * - Reuses a persisted result (localStorage/OPFS) for the same report+source,
 *   so re-opening or reloading never spends another Gemini token.
 * - `generatedAt` exposes when the cached result was produced; `regenerate`
 *   forces a fresh call.
 */
export function useAnalysis(report: AuditReport | null) {
  const geminiKey = useKeysStore((state) => state.geminiKey);
  const source = geminiKey.trim() ? "live" : "stub";
  const cacheKey = report ? `${report.url}@${report.fetchedAt}:${source}` : "";

  const save = useAnalysisCache((state) => state.save);
  const remove = useAnalysisCache((state) => state.remove);
  const cached = useAnalysisCache((state) => (cacheKey ? state.byKey[cacheKey] : undefined));

  const query = useQuery({
    queryKey: ["analysis", cacheKey],
    enabled: false,
    initialData: cached?.analysis,
    initialDataUpdatedAt: cached ? Date.parse(cached.at) : undefined,
    staleTime: Infinity,
    gcTime: Infinity,
    retry: false,
    queryFn: async (): Promise<AiAnalysis> => {
      // Check the persisted cache before spending a token.
      const existing = useAnalysisCache.getState().byKey[cacheKey];
      if (existing) return existing.analysis;

      const target = report as AuditReport;
      const key = geminiKey.trim();
      if (!key) throw new Error("Add your Gemini key in Settings to generate analysis.");
      // Lazy zod: load the model schema only when analysis actually runs, so zod
      // stays out of the /audit route entry (this is a user-triggered query).
      const { aiAnalysisModelSchema } = await import("../schema");
      const analysis: AiAnalysis = {
        source: "live",
        ...(await generateStructured(buildAnalysisPrompt(target), aiAnalysisModelSchema, key, (t) =>
          useUsageStore.getState().add(t),
        )),
      };
      save(cacheKey, analysis);
      return analysis;
    },
  });

  return {
    data: query.data,
    isFetching: query.isFetching,
    isError: query.isError,
    error: query.error,
    generatedAt: cached?.at,
    generate: () => query.refetch(),
    regenerate: () => {
      remove(cacheKey);
      return query.refetch();
    },
  };
}
