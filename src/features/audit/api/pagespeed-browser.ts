import { normalizePageSpeed } from "../adapter";
import type { AuditStrategy } from "../schema";
import type { AuditReport } from "../types";

const PAGESPEED_ENDPOINT = "https://www.googleapis.com/pagespeedonline/v5/runPagespeed";
const CATEGORIES = ["PERFORMANCE", "ACCESSIBILITY", "BEST_PRACTICES", "SEO"];
const TIMEOUT_MS = 90_000;

export class AuditError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AuditError";
  }
}

/**
 * Run a PageSpeed audit DIRECTLY from the browser with the user's own key (BYOK).
 * The key only travels browser → Google; it never touches our server.
 */
export async function runPageSpeed(
  url: string,
  strategy: AuditStrategy,
  apiKey: string,
): Promise<AuditReport> {
  const fetchedAt = new Date().toISOString();
  const params = new URLSearchParams({ url, strategy, key: apiKey });
  for (const category of CATEGORIES) params.append("category", category);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const response = await fetch(`${PAGESPEED_ENDPOINT}?${params.toString()}`, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
    });

    if (!response.ok) {
      if (response.status === 400)
        throw new AuditError("That URL could not be analyzed. Check it's a real, reachable page.");
      if (response.status === 403)
        throw new AuditError("PageSpeed rejected the request — check your API key in Settings.");
      if (response.status === 429) throw new AuditError("PageSpeed rate limit reached. Try again shortly.");
      throw new AuditError(`PageSpeed request failed (${response.status})`);
    }

    // Lazy zod: load the (large) response schema only when an audit actually runs,
    // keeping zod out of the /audit route entry. This runs on user action, not render.
    const { pageSpeedResponseSchema } = await import("../schema");
    const parsed = pageSpeedResponseSchema.safeParse(await response.json());
    if (!parsed.success) throw new AuditError("Could not parse the PageSpeed response.");

    return normalizePageSpeed(parsed.data, { url, strategy, fetchedAt });
  } catch (error) {
    if (error instanceof AuditError) throw error;
    if (error instanceof Error && error.name === "AbortError")
      throw new AuditError("PageSpeed request timed out.");
    throw new AuditError("Could not reach PageSpeed. Check your network and API key.");
  } finally {
    clearTimeout(timeout);
  }
}
