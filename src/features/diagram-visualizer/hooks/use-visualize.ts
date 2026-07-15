"use client";

import { useMutation } from "@tanstack/react-query";
import { generateStructuredFromImage } from "@/src/lib/gemini-browser";
import { useUsageStore } from "@/src/lib/usage-store";
import { useKeysStore } from "@/src/features/settings/store";
import { VISION_PROMPT } from "../prompt";
import type { DiagramGraph } from "../types";

export type ImageInput = { data: string; mimeType: string };

/** Turn an architecture diagram image into a structured graph via Gemini vision (BYOK). */
export function useVisualizeDiagram() {
  const geminiKey = useKeysStore((state) => state.geminiKey);

  return useMutation<DiagramGraph, Error, ImageInput>({
    mutationFn: async (image) => {
      const key = geminiKey.trim();
      if (!key) throw new Error("Add your Gemini key in Settings to visualize a diagram.");
      const { diagramGraphSchema } = await import("../schema");
      return generateStructuredFromImage(VISION_PROMPT, image, diagramGraphSchema, key, (t) =>
        useUsageStore.getState().add(t),
      );
    },
  });
}
