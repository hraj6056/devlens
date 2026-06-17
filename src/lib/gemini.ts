import "server-only";

import type { z } from "zod";
import { env } from "./env";

const GEMINI_MODEL = "gemini-2.5-flash";
const GEMINI_ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;
const TIMEOUT_MS = 45_000;

/** Thrown for any Gemini failure. `status` maps to an HTTP status for route handlers. */
export class GeminiError extends Error {
  constructor(
    message: string,
    readonly status = 502,
  ) {
    super(message);
    this.name = "GeminiError";
  }
}

/** True when a Gemini API key is configured; features fall back to stubs when false. */
export function isGeminiConfigured(): boolean {
  return Boolean(env.GEMINI_API_KEY);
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

/** Strip ```json … ``` fences the model sometimes adds despite JSON mode. */
function stripJsonFence(text: string): string {
  const fenced = text.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fenced ? fenced[1].trim() : text;
}

/**
 * Call Gemini with a prompt, force JSON output, and validate it against `schema`.
 * Returns the parsed, typed value — or throws `GeminiError`. Caller must check
 * `isGeminiConfigured()` first and provide its own stub fallback.
 */
export async function generateStructured<T>(
  prompt: string,
  schema: z.ZodType<T>,
  temperature = 0.4,
): Promise<T> {
  const apiKey = env.GEMINI_API_KEY;
  if (!apiKey) throw new GeminiError("Gemini is not configured", 500);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const response = await fetch(`${GEMINI_ENDPOINT}?key=${apiKey}`, {
      method: "POST",
      signal: controller.signal,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: "application/json",
          temperature,
          maxOutputTokens: 8192,
          // Disable "thinking" — its tokens otherwise eat the output budget and truncate the JSON.
          thinkingConfig: { thinkingBudget: 0 },
        },
      }),
    });

    if (!response.ok) {
      throw new GeminiError(
        `Gemini request failed (${response.status})`,
        response.status === 429 ? 429 : 502,
      );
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
      throw new GeminiError(
        finishReason === "MAX_TOKENS"
          ? "Gemini response was cut off (too long)"
          : "Gemini returned non-JSON output",
      );
    }

    const parsed = schema.safeParse(json);
    if (!parsed.success) throw new GeminiError("Gemini output did not match the expected shape");
    return parsed.data;
  } catch (error) {
    if (error instanceof GeminiError) throw error;
    if (error instanceof Error && error.name === "AbortError") {
      throw new GeminiError("Gemini request timed out", 504);
    }
    throw new GeminiError("Gemini request failed");
  } finally {
    clearTimeout(timeout);
  }
}
