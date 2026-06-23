"use client";

import { useMutation } from "@tanstack/react-query";
import { generateStructured } from "@/src/lib/gemini-browser";
import { useUsageStore } from "@/src/lib/usage-store";
import { useKeysStore } from "@/src/features/settings/store";
import { buildArchitecturePrompt } from "../prompt";
import type { ArchitecturePlan } from "../types";

/** Generates an architecture plan via Gemini (BYOK); requires a key. */
export function useArchitecture() {
  const geminiKey = useKeysStore((state) => state.geminiKey);

  return useMutation<ArchitecturePlan, Error, string>({
    mutationFn: async (description) => {
      const key = geminiKey.trim();
      if (!key) throw new Error("Add your Gemini key in Settings to generate a plan.");
      // Lazy zod: schema loads only when generating → off the /architecture entry.
      const { architecturePlanModelSchema } = await import("../schema");
      const model = await generateStructured(
        buildArchitecturePrompt(description),
        architecturePlanModelSchema,
        key,
        (t) => useUsageStore.getState().add(t),
      );
      return { source: "live", feature: description, ...model };
    },
  });
}
