import "server-only";

import { generateStructured, isGeminiConfigured } from "@/src/lib/gemini";
import { buildStubDesign } from "../data";
import { buildSystemDesignPrompt } from "../prompt";
import { systemDesignModelSchema } from "../schema";
import type { SystemDesign } from "../types";

export { GeminiError as SystemDesignError } from "@/src/lib/gemini";

/**
 * Generate a frontend system design with Gemini.
 * Falls back to a deterministic stub design when no API key is set.
 */
export async function generateDesign(description: string): Promise<SystemDesign> {
  if (!isGeminiConfigured()) {
    return buildStubDesign(description);
  }
  const model = await generateStructured(buildSystemDesignPrompt(description), systemDesignModelSchema);
  return { source: "live", system: description, ...model };
}
