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

/** Total tokens consumed by a call, from Gemini's usageMetadata. */
function extractUsage(payload: unknown): number {
  if (typeof payload !== "object" || payload === null) return 0;
  const total = (payload as { usageMetadata?: { totalTokenCount?: unknown } }).usageMetadata?.totalTokenCount;
  return typeof total === "number" ? total : 0;
}

/**
 * Call Gemini DIRECTLY from the browser with the user's own key (BYOK) and
 * validate the JSON response against `schema`. The key only ever travels
 * browser → Google; it never touches our server.
 */
const MAX_ATTEMPTS = 3;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Backoff for a 429: honour Retry-After (capped at 10s), else exponential. */
function retryDelayMs(response: Response, attempt: number): number {
  const header = Number(response.headers.get("retry-after"));
  if (Number.isFinite(header) && header > 0) return Math.min(header * 1000, 10_000);
  return Math.min(1500 * 2 ** (attempt - 1), 8000);
}

type GeminiPart = { text: string } | { inline_data: { mime_type: string; data: string } };

/** Text-only structured generation (BYOK). */
export async function generateStructured<T>(
  prompt: string,
  schema: z.ZodType<T>,
  apiKey: string,
  onUsage?: (tokens: number) => void,
): Promise<T> {
  return generateFromParts([{ text: prompt }], schema, apiKey, onUsage);
}

/** Multimodal structured generation — prompt + an inline image (base64), BYOK. */
export async function generateStructuredFromImage<T>(
  prompt: string,
  image: { data: string; mimeType: string },
  schema: z.ZodType<T>,
  apiKey: string,
  onUsage?: (tokens: number) => void,
): Promise<T> {
  return generateFromParts(
    [{ text: prompt }, { inline_data: { mime_type: image.mimeType, data: image.data } }],
    schema,
    apiKey,
    onUsage,
  );
}

async function generateFromParts<T>(
  parts: GeminiPart[],
  schema: z.ZodType<T>,
  apiKey: string,
  onUsage?: (tokens: number) => void,
): Promise<T> {
  const body = JSON.stringify({
    contents: [{ parts }],
    generationConfig: {
      responseMimeType: "application/json",
      temperature: 0.4,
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

      // Rate limited — wait and retry before giving up.
      if (response.status === 429) {
        if (attempt < MAX_ATTEMPTS) {
          const delay = retryDelayMs(response, attempt);
          clearTimeout(timeout);
          await sleep(delay);
          continue;
        }
        throw new GeminiError("Gemini rate limit reached — wait a minute and retry (free-tier quota).");
      }

      if (!response.ok) {
        if (response.status === 400 || response.status === 403) {
          throw new GeminiError("Gemini rejected the request — check your API key in Settings.");
        }
        throw new GeminiError(`Gemini request failed (${response.status})`);
      }

      const payload = await response.json();
      const { text, finishReason } = extractCandidate(payload);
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
      onUsage?.(extractUsage(payload));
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

  throw new GeminiError("Gemini rate limit reached — wait a minute and retry (free-tier quota).");
}
