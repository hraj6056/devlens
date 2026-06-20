"use client";

import { useMutation } from "@tanstack/react-query";
import { generateStructured } from "@/src/lib/gemini-browser";
import { useUsageStore } from "@/src/lib/usage-store";
import { useKeysStore } from "@/src/features/settings/store";
import { buildReviewPrompt } from "../prompt";
import { reviewModelSchema } from "../schema";
import type { ReviewFile, ReviewResult } from "../types";

/** Reviews one or more pasted React files via Gemini (BYOK); requires a key. */
export function useReview() {
  const geminiKey = useKeysStore((state) => state.geminiKey);

  return useMutation<ReviewResult, Error, ReviewFile[]>({
    mutationFn: async (files) => {
      const key = geminiKey.trim();
      if (!key) throw new Error("Add your Gemini key in Settings to review components.");
      const model = await generateStructured(buildReviewPrompt(files), reviewModelSchema, key, (t) =>
        useUsageStore.getState().add(t),
      );
      return { source: "live", ...model };
    },
  });
}
