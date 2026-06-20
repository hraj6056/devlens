import type { CruxMetric, CruxRating, CruxReport } from "./types";

const ENDPOINT = "https://chromeuxreport.googleapis.com/v1/records:queryRecord";

// CrUX metric id → label + thresholds [good ≤, needs-improvement ≤] and formatter.
const METRICS: {
  id: string;
  label: string;
  good: number;
  ni: number;
  format: (n: number) => string;
}[] = [
  {
    id: "largest_contentful_paint",
    label: "LCP",
    good: 2500,
    ni: 4000,
    format: (n) => `${(n / 1000).toFixed(2)} s`,
  },
  { id: "interaction_to_next_paint", label: "INP", good: 200, ni: 500, format: (n) => `${Math.round(n)} ms` },
  { id: "cumulative_layout_shift", label: "CLS", good: 0.1, ni: 0.25, format: (n) => n.toFixed(2) },
  {
    id: "first_contentful_paint",
    label: "FCP",
    good: 1800,
    ni: 3000,
    format: (n) => `${(n / 1000).toFixed(2)} s`,
  },
  {
    id: "experimental_time_to_first_byte",
    label: "TTFB",
    good: 800,
    ni: 1800,
    format: (n) => `${Math.round(n)} ms`,
  },
];

function rate(value: number, good: number, ni: number): CruxRating {
  if (value <= good) return "good";
  if (value <= ni) return "needs-improvement";
  return "poor";
}

export type RawMetric = {
  percentiles?: { p75?: number | string };
  histogram?: { density?: number }[];
};
type RawResponse = {
  record?: { metrics?: Record<string, RawMetric>; collectionPeriod?: unknown };
  urlNormalizationDetails?: unknown;
};

export function parseMetrics(metrics: Record<string, RawMetric>): CruxMetric[] {
  const out: CruxMetric[] = [];
  for (const def of METRICS) {
    const raw = metrics[def.id];
    const p75 = Number(raw?.percentiles?.p75);
    if (!Number.isFinite(p75)) continue;
    const bins = raw?.histogram ?? [];
    const dist: [number, number, number] = [
      bins[0]?.density ?? 0,
      bins[1]?.density ?? 0,
      bins[2]?.density ?? 0,
    ];
    out.push({
      key: def.id,
      label: def.label,
      display: def.format(p75),
      p75,
      rating: rate(p75, def.good, def.ni),
      distribution: dist,
    });
  }
  return out;
}

async function query(body: object, key: string): Promise<RawResponse | null> {
  const res = await fetch(`${ENDPOINT}?key=${encodeURIComponent(key)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (res.status === 404) return null; // no field data for this url/origin

  if (!res.ok) {
    // Surface Google's own reason — the actionable bit lives in error.message.
    let reason = "";
    try {
      reason = ((await res.json()) as { error?: { message?: string } })?.error?.message ?? "";
    } catch {
      /* non-JSON error body */
    }
    if (res.status === 403) {
      throw new Error(
        "CrUX is blocked for this key (403). Enable the “Chrome UX Report API” on the key's Google Cloud project (it's separate from PageSpeed).",
      );
    }
    if (res.status === 400) {
      throw new Error(
        `CrUX rejected the request (400)${reason ? `: ${reason}` : ""}. Usually the API key is invalid or restricted so it can't call the Chrome UX Report API — check the key's API restrictions in Google Cloud.`,
      );
    }
    throw new Error(`CrUX request failed (${res.status})${reason ? `: ${reason}` : ""}.`);
  }
  return (await res.json()) as RawResponse;
}

const formFactorFor = (strategy: "mobile" | "desktop") => (strategy === "desktop" ? "DESKTOP" : "PHONE");

/**
 * Fetch real-user field data from CrUX for a URL (BYOK, browser→Google). Tries
 * the exact URL first, then falls back to origin-level data. Returns null when
 * Chrome has no field data (common for low-traffic sites).
 */
export async function fetchCrux(
  url: string,
  strategy: "mobile" | "desktop",
  key: string,
): Promise<CruxReport | null> {
  const formFactor = formFactorFor(strategy);
  const metricsList = METRICS.map((m) => m.id);

  // URL-level first.
  const byUrl = await query({ url, formFactor, metrics: metricsList }, key);
  if (byUrl?.record?.metrics) {
    const metrics = parseMetrics(byUrl.record.metrics);
    if (metrics.length) return { scope: "url", collectionPeriod: "last 28 days", metrics };
  }

  // Fall back to origin-level.
  let origin: string;
  try {
    origin = new URL(url).origin;
  } catch {
    return null;
  }
  const byOrigin = await query({ origin, formFactor, metrics: metricsList }, key);
  if (byOrigin?.record?.metrics) {
    const metrics = parseMetrics(byOrigin.record.metrics);
    if (metrics.length) return { scope: "origin", collectionPeriod: "last 28 days", metrics };
  }

  return null;
}
