import "server-only";

import { generateStructured, isGeminiConfigured } from "@/src/lib/gemini";
import { buildStubPlan } from "../data";
import { buildArchitecturePrompt } from "../prompt";
import { architecturePlanModelSchema } from "../schema";
import type { ArchitecturePlan } from "../types";

export { GeminiError as ArchitectureError } from "@/src/lib/gemini";

/**
 * Generate an architecture plan for a feature description with Gemini.
 * Falls back to a deterministic stub plan when no API key is set.
 */
export async function generatePlan(description: string): Promise<ArchitecturePlan> {
  if (!isGeminiConfigured()) {
    return buildStubPlan(description);
  }
  const model = await generateStructured(buildArchitecturePrompt(description), architecturePlanModelSchema);
  return { source: "live", feature: description, ...model };
}
