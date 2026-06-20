"use client";

import { useMemo } from "react";
import { useReportArchive } from "@/src/features/history/archive";
import { useMetricsLog, type MetricPoint } from "@/src/features/history/metrics-log";
import { useKeysStore } from "@/src/features/settings/store";
import { useUsageStore } from "@/src/lib/usage-store";
import type { ReportKind } from "@/src/features/history/archive";

export type DashboardMetrics = {
  totalReports: number;
  totalAudits: number;
  byKind: { kind: ReportKind; count: number }[];
  recent: { id: string; kind: ReportKind; title: string; createdAt: string }[];
  /** Audit URLs that have ≥1 logged point, most-recent first. */
  trackedUrls: string[];
  /** Chronological points for a given URL (selector in the UI). */
  seriesByUrl: Record<string, MetricPoint[]>;
  latest: MetricPoint | null;
  /** Performance delta vs the previous run of the same URL (null if first). */
  perfDelta: number | null;
  engines: { pagespeed: boolean; gemini: boolean; github: boolean };
  tokens: number;
  calls: number;
  budget: number;
};

export function useDashboardMetrics(): DashboardMetrics {
  const points = useMetricsLog((s) => s.points);
  const entries = useReportArchive((s) => s.entries);
  const pagespeed = useKeysStore((s) => s.pagespeedKey.trim().length > 0);
  const gemini = useKeysStore((s) => s.geminiKey.trim().length > 0);
  const github = useKeysStore((s) => s.githubToken.trim().length > 0);
  const tokens = useUsageStore((s) => s.tokens);
  const calls = useUsageStore((s) => s.calls);
  const budget = useUsageStore((s) => s.budget);

  return useMemo(() => {
    const seriesByUrl: Record<string, MetricPoint[]> = {};
    for (const p of points) (seriesByUrl[p.url] ??= []).push(p);
    for (const url of Object.keys(seriesByUrl)) seriesByUrl[url].sort((a, b) => a.ts - b.ts);

    // Tracked URLs ordered by most-recent point.
    const trackedUrls = Object.keys(seriesByUrl).sort(
      (a, b) => (seriesByUrl[b].at(-1)?.ts ?? 0) - (seriesByUrl[a].at(-1)?.ts ?? 0),
    );

    const latest = points.length ? points.reduce((a, b) => (b.ts > a.ts ? b : a)) : null;
    let perfDelta: number | null = null;
    if (latest) {
      const series = seriesByUrl[latest.url];
      if (series.length >= 2) perfDelta = latest.performance - series[series.length - 2].performance;
    }

    const kindCount = new Map<ReportKind, number>();
    for (const e of entries) kindCount.set(e.kind, (kindCount.get(e.kind) ?? 0) + 1);
    const byKind = [...kindCount.entries()]
      .map(([kind, count]) => ({ kind, count }))
      .sort((a, b) => b.count - a.count);

    const recent = entries
      .slice()
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
      .slice(0, 8)
      .map((e) => ({ id: e.id, kind: e.kind, title: e.title, createdAt: e.createdAt }));

    return {
      totalReports: entries.length,
      totalAudits: points.length,
      byKind,
      recent,
      trackedUrls,
      seriesByUrl,
      latest,
      perfDelta,
      engines: { pagespeed, gemini, github },
      tokens,
      calls,
      budget,
    };
  }, [points, entries, pagespeed, gemini, github, tokens, calls, budget]);
}
