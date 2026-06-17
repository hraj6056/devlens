import "server-only";

import { env } from "@/src/lib/env";
import { normalizePageSpeed } from "../adapter";
import { buildStubReport } from "../data";
import { pageSpeedResponseSchema, type AuditStrategy } from "../schema";
import type { AuditReport } from "../types";

const PAGESPEED_ENDPOINT = "https://www.googleapis.com/pagespeedonline/v5/runPagespeed";
const CATEGORIES = ["PERFORMANCE", "ACCESSIBILITY", "BEST_PRACTICES", "SEO"];
const TIMEOUT_MS = 60_000;

export class AuditError extends Error {
  constructor(
    message: string,
    readonly status = 502,
  ) {
    super(message);
    this.name = "AuditError";
  }
}

function buildRequestUrl(url: string, strategy: AuditStrategy, apiKey: string): string {
  const params = new URLSearchParams({ url, strategy, key: apiKey });
  for (const category of CATEGORIES) params.append("category", category);
  return `${PAGESPEED_ENDPOINT}?${params.toString()}`;
}

/**
 * Run a PageSpeed audit and return the normalized UI model.
 * Falls back to a stub report when no API key is configured, so the
 * feature is usable end-to-end before a key is provisioned.
 */
export async function fetchAuditReport(url: string, strategy: AuditStrategy): Promise<AuditReport> {
  const fetchedAt = new Date().toISOString();
  const apiKey = env.GOOGLE_PAGESPEED_API_KEY;

  if (!apiKey) {
    return buildStubReport(url, strategy, fetchedAt);
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const response = await fetch(buildRequestUrl(url, strategy, apiKey), {
      signal: controller.signal,
      headers: { Accept: "application/json" },
    });

    if (!response.ok) {
      // PageSpeed 400 = it couldn't load/analyze the URL (bad/unreachable site) → treat as client error.
      if (response.status === 400) {
        throw new AuditError("That URL could not be analyzed. Check it's a real, reachable page.", 400);
      }
      if (response.status === 429) {
        throw new AuditError("PageSpeed rate limit reached. Try again shortly.", 429);
      }
      throw new AuditError(`PageSpeed request failed (${response.status})`, 502);
    }

    const json: unknown = await response.json();
    const parsed = pageSpeedResponseSchema.safeParse(json);
    if (!parsed.success) {
      throw new AuditError("Could not parse PageSpeed response");
    }

    return normalizePageSpeed(parsed.data, { url, strategy, fetchedAt });
  } catch (error) {
    if (error instanceof AuditError) throw error;
    if (error instanceof Error && error.name === "AbortError") {
      throw new AuditError("PageSpeed request timed out", 504);
    }
    throw new AuditError("PageSpeed request failed");
  } finally {
    clearTimeout(timeout);
  }
}
