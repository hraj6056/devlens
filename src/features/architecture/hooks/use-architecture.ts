"use client";

import { useMutation } from "@tanstack/react-query";
import { generateStructured } from "@/src/lib/gemini-browser";
import { useKeysStore } from "@/src/features/settings/store";
import { buildStubPlan } from "../data";
import { buildArchitecturePrompt } from "../prompt";
import { architecturePlanModelSchema } from "../schema";
import type { ArchitecturePlan } from "../types";

/** Generates an architecture plan via Gemini (BYOK) or a stub when no key is set. */
export function useArchitecture() {
  const geminiKey = useKeysStore((state) => state.geminiKey);

  return useMutation<ArchitecturePlan, Error, string>({
    mutationFn: async (description) => {
      const key = geminiKey.trim();
      if (!key) return buildStubPlan(description);
      const model = await generateStructured(
        buildArchitecturePrompt(description),
        architecturePlanModelSchema,
        key,
      );
      return { source: "live", feature: description, ...model };
    },
  });
}
