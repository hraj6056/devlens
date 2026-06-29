"use client";

import { useMutation } from "@tanstack/react-query";
import { generateStructured } from "@/src/lib/gemini-browser";
import { useUsageStore } from "@/src/lib/usage-store";
import { useKeysStore } from "@/src/features/settings/store";
import type { FileHeat } from "./aggregate";
import { buildHeatPrompt, type HeatExplain } from "./ai-schema";

/** Explain one hot file via Gemini (BYOK) — why it's hot + the fix. Explicit trigger. */
export function useHeatExplain() {
  const geminiKey = useKeysStore((state) => state.geminiKey);

  return useMutation<HeatExplain & { file: string }, Error, FileHeat>({
    mutationFn: async (file) => {
      const key = geminiKey.trim();
      if (!key) throw new Error("Add your Gemini key in Settings to explain this hotspot.");
      const { heatExplainSchema } = await import("./ai-schema");
      const result = await generateStructured(buildHeatPrompt(file), heatExplainSchema, key, (t) =>
        useUsageStore.getState().add(t),
      );
      return { ...result, file: file.file };
    },
  });
}
