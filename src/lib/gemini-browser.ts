import type { z } from "zod";

const GEMINI_MODEL = "gemini-2.5-flash";
const GEMINI_ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;
const TIMEOUT_MS = 45_000;

export class GeminiError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GeminiError";
  }
}

function extractCandidate(payload: unknown): { text: string; finishReason?: string } {
  if (typeof payload !== "object" || payload === null) return { text: "" };
  const candidate = (payload as { candidates?: unknown[] }).candidates?.[0] as
    | { content?: { parts?: { text?: unknown }[] }; finishReason?: string }
    | undefined;
  const parts = candidate?.content?.parts ?? [];
  const text = parts
    .map((part) => (typeof part.text === "string" ? part.text : ""))
    .join("")
    .trim();
  return { text, finishReason: candidate?.finishReason };
}

function stripJsonFence(text: string): string {
  const fenced = text.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fenced ? fenced[1].trim() : text;
}

/**
 * Call Gemini DIRECTLY from the browser with the user's own key (BYOK) and
 * validate the JSON response against `schema`. The key only ever travels
 * browser → Google; it never touches our server.
 */
export async function generateStructured<T>(
  prompt: string,
  schema: z.ZodType<T>,
  apiKey: string,
): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const response = await fetch(`${GEMINI_ENDPOINT}?key=${encodeURIComponent(apiKey)}`, {
      method: "POST",
      signal: controller.signal,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0.4,
          thinkingConfig: { thinkingBudget: 0 },
          maxOutputTokens: 8192,
        },
      }),
    });

    if (!response.ok) {
      if (response.status === 400 || response.status === 403) {
        throw new GeminiError("Gemini rejected the request — check your API key in Settings.");
      }
      if (response.status === 429) throw new GeminiError("Gemini rate limit reached. Try again shortly.");
      throw new GeminiError(`Gemini request failed (${response.status})`);
    }

    const { text, finishReason } = extractCandidate(await response.json());
    if (!text) {
      throw new GeminiError(
        finishReason === "MAX_TOKENS"
          ? "Gemini response was cut off (too long)"
          : "Empty response from Gemini",
      );
    }

    let json: unknown;
    try {
      json = JSON.parse(stripJsonFence(text));
    } catch {
      throw new GeminiError("Gemini returned non-JSON output");
    }

    const parsed = schema.safeParse(json);
    if (!parsed.success) throw new GeminiError("Gemini output did not match the expected shape");
    return parsed.data;
  } catch (error) {
    if (error instanceof GeminiError) throw error;
    if (error instanceof Error && error.name === "AbortError")
      throw new GeminiError("Gemini request timed out");
    throw new GeminiError("Could not reach Gemini. Check your network and API key.");
  } finally {
    clearTimeout(timeout);
  }
}
