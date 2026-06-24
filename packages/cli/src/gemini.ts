import type { z } from "zod";

/**
 * Node-side Gemini client for the CLI (mirrors src/lib/gemini-browser but keyed by the
 * GEMINI_API_KEY env var instead of BYOK). Same REST shape: structured JSON validated
 * against a zod schema, with 429 backoff. Used by `analyze --explain` to ground each
 * insight in the real source and return a paste-able fix.
 */

const GEMINI_MODEL = "gemini-2.5-flash";
const GEMINI_ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;
const TIMEOUT_MS = 45_000;
const MAX_ATTEMPTS = 3;

export class GeminiError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GeminiError";
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function extractText(payload: unknown): { text: string; finishReason?: string } {
  const candidate = (payload as { candidates?: unknown[] })?.candidates?.[0] as
    | { content?: { parts?: { text?: unknown }[] }; finishReason?: string }
    | undefined;
  const text = (candidate?.content?.parts ?? [])
    .map((p) => (typeof p.text === "string" ? p.text : ""))
    .join("")
    .trim();
  return { text, finishReason: candidate?.finishReason };
}

function stripJsonFence(text: string): string {
  const fenced = text.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fenced ? fenced[1].trim() : text;
}

function retryDelayMs(response: Response, attempt: number): number {
  const header = Number(response.headers.get("retry-after"));
  if (Number.isFinite(header) && header > 0) return Math.min(header * 1000, 10_000);
  return Math.min(1500 * 2 ** (attempt - 1), 8000);
}

/** Call Gemini and validate the JSON response against `schema`. Throws GeminiError. */
export async function generateStructured<T>(
  prompt: string,
  schema: z.ZodType<T>,
  apiKey: string,
): Promise<T> {
  const body = JSON.stringify({
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig: {
      responseMimeType: "application/json",
      temperature: 0.3,
      thinkingConfig: { thinkingBudget: 0 },
      maxOutputTokens: 8192,
    },
  });

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      const response = await fetch(`${GEMINI_ENDPOINT}?key=${encodeURIComponent(apiKey)}`, {
        method: "POST",
        signal: controller.signal,
        headers: { "Content-Type": "application/json" },
        body,
      });
      if (response.status === 429 && attempt < MAX_ATTEMPTS) {
        clearTimeout(timeout);
        await sleep(retryDelayMs(response, attempt));
        continue;
      }
      if (!response.ok) {
        if (response.status === 400 || response.status === 403)
          throw new GeminiError("Gemini rejected the request — check GEMINI_API_KEY.");
        throw new GeminiError(`Gemini request failed (${response.status})`);
      }
      const payload = await response.json();
      const { text, finishReason } = extractText(payload);
      if (!text)
        throw new GeminiError(
          finishReason === "MAX_TOKENS"
            ? "Gemini response was cut off (too long)"
            : "Empty response from Gemini",
        );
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
      throw new GeminiError("Could not reach Gemini. Check your network and GEMINI_API_KEY.");
    } finally {
      clearTimeout(timeout);
    }
  }
  throw new GeminiError("Gemini rate limit reached — wait a minute and retry.");
}
