import "server-only";

import { generateStructured, isGeminiConfigured } from "@/src/lib/gemini";
import { buildStubReview } from "../data";
import { buildReviewPrompt } from "../prompt";
import { reviewModelSchema } from "../schema";
import type { ReviewResult } from "../types";

export { GeminiError as ReviewError } from "@/src/lib/gemini";

/**
 * Review a pasted React component with Gemini.
 * Falls back to a generic stub review when no API key is set.
 */
export async function reviewComponent(code: string): Promise<ReviewResult> {
  if (!isGeminiConfigured()) {
    return buildStubReview(code);
  }
  const model = await generateStructured(buildReviewPrompt(code), reviewModelSchema);
  return { source: "live", ...model };
}
