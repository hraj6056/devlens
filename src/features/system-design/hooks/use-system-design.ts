"use client";

import { useMutation } from "@tanstack/react-query";
import { generateStructured } from "@/src/lib/gemini-browser";
import { useKeysStore } from "@/src/features/settings/store";
import { buildStubDesign } from "../data";
import { buildSystemDesignPrompt } from "../prompt";
import { systemDesignModelSchema } from "../schema";
import type { SystemDesign } from "../types";

/** Generates a frontend system design via Gemini (BYOK) or a stub when no key is set. */
export function useSystemDesign() {
  const geminiKey = useKeysStore((state) => state.geminiKey);

  return useMutation<SystemDesign, Error, string>({
    mutationFn: async (description) => {
      const key = geminiKey.trim();
      if (!key) return buildStubDesign(description);
      const model = await generateStructured(
        buildSystemDesignPrompt(description),
        systemDesignModelSchema,
        key,
      );
      return { source: "live", system: description, ...model };
    },
  });
}
