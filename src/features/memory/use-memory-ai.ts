"use client";

import { useMutation } from "@tanstack/react-query";
import { generateStructured } from "@/src/lib/gemini-browser";
import { useUsageStore } from "@/src/lib/usage-store";
import { useKeysStore } from "@/src/features/settings/store";
import { buildMemoryPrompt } from "./ai-prompt";
import type { MemoryAiResult } from "./ai-schema";
import type { MemoryReport } from "./types";

/** Explain a heap report via Gemini (BYOK); requires a key. Explicit trigger. */
export function useMemoryAi() {
  const geminiKey = useKeysStore((state) => state.geminiKey);

  return useMutation<MemoryAiResult, Error, MemoryReport>({
    mutationFn: async (report) => {
      const key = geminiKey.trim();
      if (!key) throw new Error("Add your Gemini key in Settings to explain this snapshot.");
      // Lazy zod: load the model schema only when analysis runs → keeps zod off the /memory entry.
      const { memoryAiModelSchema } = await import("./ai-schema");
      return generateStructured(buildMemoryPrompt(report), memoryAiModelSchema, key, (t) =>
        useUsageStore.getState().add(t),
      );
    },
  });
}
