"use client";

import { useMutation } from "@tanstack/react-query";
import { generateStructured } from "@/src/lib/gemini-browser";
import { useUsageStore } from "@/src/lib/usage-store";
import { useKeysStore } from "@/src/features/settings/store";
import { buildReviewPrompt } from "../prompt";
import type { ReviewFile, ReviewResult } from "../types";

/** Files plus optional offline-lint context to prime the prompt. */
export type ReviewInput = { files: ReviewFile[]; lintContext?: string };

/** Reviews one or more pasted React files via Gemini (BYOK); requires a key. */
export function useReview() {
  const geminiKey = useKeysStore((state) => state.geminiKey);

  return useMutation<ReviewResult, Error, ReviewInput>({
    mutationFn: async ({ files, lintContext }) => {
      const key = geminiKey.trim();
      if (!key) throw new Error("Add your Gemini key in Settings to review components.");
      // Lazy zod: schema loads only when a review runs → off the /review entry.
      const { reviewModelSchema } = await import("../schema");
      const model = await generateStructured(
        buildReviewPrompt(files, lintContext),
        reviewModelSchema,
        key,
        (t) => useUsageStore.getState().add(t),
      );
      return { source: "live", ...model };
    },
  });
}
