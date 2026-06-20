"use client";

import { SectionPanel } from "@/src/components/dashboard/section-panel";
import { StatusPill } from "@/src/components/dashboard/status-pill";
import { useCrux } from "./use-crux";
import type { CruxMetric, CruxRating } from "./types";

const RATING_TONE: Record<CruxRating, "good" | "warn" | "neutral"> = {
  good: "good",
  "needs-improvement": "neutral",
  poor: "warn",
};
const RATING_LABEL: Record<CruxRating, string> = {
  good: "Good",
  "needs-improvement": "Needs work",
  poor: "Poor",
};
const BUCKET_COLOR = ["var(--good)", "var(--warn)", "var(--bad)"];

function MetricRow({ metric }: { metric: CruxMetric }) {
  return (
    <div className="tile min-w-0 p-3.5">
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
        <p className="text-muted font-mono text-xs font-medium tracking-wide">{metric.label}</p>
        <StatusPill tone={RATING_TONE[metric.rating]}>{RATING_LABEL[metric.rating]}</StatusPill>
      </div>
      <p className="text-ink mt-2 font-mono text-xl font-semibold tabular-nums">{metric.display}</p>
      {/* Real-user distribution: good / needs-improvement / poor */}
      <div className="mt-2.5 flex h-1.5 overflow-hidden rounded-full" aria-hidden>
        {metric.distribution.map((d, i) => (
          <div key={i} style={{ width: `${d * 100}%`, background: BUCKET_COLOR[i] }} />
        ))}
      </div>
    </div>
  );
}

/** Real-user (field) Core Web Vitals from CrUX, shown beside the Lighthouse lab data. */
export function CruxPanel({ url, strategy }: { url: string; strategy: "mobile" | "desktop" }) {
  const crux = useCrux(url, strategy);

  // Stay quiet unless there's something to show — no key, no data, or still loading.
  if (crux.isLoading) {
    return (
      <SectionPanel title="Field Data" eyebrow="Real users · CrUX">
        <div className="skeleton h-20 w-full rounded-md" aria-hidden />
      </SectionPanel>
    );
  }
  if (crux.isError) {
    return (
      <SectionPanel title="Field Data" eyebrow="Real users · CrUX">
        <p className="text-muted text-sm">
          {crux.error instanceof Error ? crux.error.message : "Couldn't load field data."}
        </p>
      </SectionPanel>
    );
  }
  if (!crux.data) {
    return (
      <SectionPanel title="Field Data" eyebrow="Real users · CrUX">
        <p className="text-muted text-sm leading-6">
          No Chrome field data for this URL — it needs enough real-user traffic to appear in the Chrome UX
          Report. Lab scores above still apply.
        </p>
      </SectionPanel>
    );
  }

  const { scope, metrics, collectionPeriod } = crux.data;
  return (
    <SectionPanel
      title="Field Data"
      eyebrow={`Real users · CrUX · ${scope === "url" ? "this URL" : "whole origin"}`}
    >
      <div className="space-y-3">
        <p className="text-faint text-xs leading-5">
          p75 across real Chrome users ({collectionPeriod})
          {scope === "origin" ? " — no URL-level data, showing origin-wide." : ""}. Complements the lab scores
          above.
        </p>
        <div className="grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {metrics.map((m) => (
            <MetricRow key={m.key} metric={m} />
          ))}
        </div>
      </div>
    </SectionPanel>
  );
}
