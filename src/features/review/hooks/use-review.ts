"use client";

import { useMutation } from "@tanstack/react-query";
import { generateStructured } from "@/src/lib/gemini-browser";
import { useKeysStore } from "@/src/features/settings/store";
import { buildStubReview } from "../data";
import { buildReviewPrompt } from "../prompt";
import { reviewModelSchema } from "../schema";
import type { ReviewResult } from "../types";

/** Reviews a pasted React component via Gemini (BYOK) or a stub when no key is set. */
export function useReview() {
  const geminiKey = useKeysStore((state) => state.geminiKey);

  return useMutation<ReviewResult, Error, string>({
    mutationFn: async (code) => {
      const key = geminiKey.trim();
      if (!key) return buildStubReview(code);
      const model = await generateStructured(buildReviewPrompt(code), reviewModelSchema, key);
      return { source: "live", ...model };
    },
  });
}
