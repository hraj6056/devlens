"use client";

import { useMutation } from "@tanstack/react-query";
import { generateStructured } from "@/src/lib/gemini-browser";
import { useUsageStore } from "@/src/lib/usage-store";
import { useKeysStore } from "@/src/features/settings/store";
import { buildSystemDesignPrompt } from "../prompt";
import type { SystemDesign } from "../types";

/** Generates a frontend system design via Gemini (BYOK); requires a key. */
export function useSystemDesign() {
  const geminiKey = useKeysStore((state) => state.geminiKey);

  return useMutation<SystemDesign, Error, string>({
    mutationFn: async (description) => {
      const key = geminiKey.trim();
      if (!key) throw new Error("Add your Gemini key in Settings to generate a design.");
      // Lazy zod: schema loads only when generating → off the /system-design entry.
      const { systemDesignModelSchema } = await import("../schema");
      const model = await generateStructured(
        buildSystemDesignPrompt(description),
        systemDesignModelSchema,
        key,
        (t) => useUsageStore.getState().add(t),
      );
      return { source: "live", system: description, ...model };
    },
  });
}
