import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { adaptiveStorage } from "@/src/lib/adaptive-storage";
import type { AiAnalysis } from "./types";

type Entry = { analysis: AiAnalysis; at: string };

type AnalysisCache = {
  /** Persisted AI analyses keyed by `${url}@${fetchedAt}:${source}` so a result is
   *  never re-generated (no token spend) for a report that's already been analyzed. */
  byKey: Record<string, Entry>;
  save: (key: string, analysis: AiAnalysis) => void;
  remove: (key: string) => void;
};

export const useAnalysisCache = create<AnalysisCache>()(
  persist(
    (set) => ({
      byKey: {},
      save: (key, analysis) =>
        set((state) => ({ byKey: { ...state.byKey, [key]: { analysis, at: new Date().toISOString() } } })),
      remove: (key) =>
        set((state) => {
          const next = { ...state.byKey };
          delete next[key];
          return { byKey: next };
        }),
    }),
    { name: "devlens-analysis-cache-v2", storage: createJSONStorage(() => adaptiveStorage) },
  ),
);
