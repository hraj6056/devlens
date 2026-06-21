"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { adaptiveStorage } from "./adaptive-storage";

type ToolCache = {
  /** Last result per `${tool}:${url}` so tab switches / route changes don't lose it. */
  byKey: Record<string, unknown>;
  save: (key: string, value: unknown) => void;
};

/**
 * Persisted cache for mutation-based tool results (runtime scan, security,
 * CSS) — keeps them shown across tab switches and navigation, the way the
 * audit (history) and AI analysis (analysis cache) already persist.
 */
export const useToolCache = create<ToolCache>()(
  persist(
    (set) => ({
      byKey: {},
      save: (key, value) => set((state) => ({ byKey: { ...state.byKey, [key]: value } })),
    }),
    { name: "devlens-tool-cache", storage: createJSONStorage(() => adaptiveStorage) },
  ),
);

/** Read a typed cached result for a tool+url, or undefined. */
export function useCachedResult<T>(tool: string, url: string | undefined): T | undefined {
  return useToolCache((s) => (url ? (s.byKey[`${tool}:${url}`] as T | undefined) : undefined));
}
