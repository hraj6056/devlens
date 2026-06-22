"use client";

import { useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { ArrowDown, ArrowUp, LayoutDashboard, Minus } from "lucide-react";
import { EmptyState } from "@/src/components/dashboard/empty-state";
import { SectionPanel } from "@/src/components/dashboard/section-panel";
import { StatusPill } from "@/src/components/dashboard/status-pill";
import type { ReportKind } from "@/src/features/history/archive";
import { RunHistoryPanel } from "@/src/features/history-sync/components/run-history-panel";
import { useDashboardMetrics } from "../use-dashboard-metrics";

const ScoreTrend = dynamic(() => import("./trend-charts").then((m) => m.ScoreTrend), {
  ssr: false,
  loading: () => <div className="skeleton h-[200px] rounded-md" aria-hidden />,
});
const VitalsTrend = dynamic(() => import("./trend-charts").then((m) => m.VitalsTrend), {
  ssr: false,
  loading: () => <div className="skeleton h-[200px] rounded-md" aria-hidden />,
});

const KIND_LABEL: Record<ReportKind, string> = {
  audit: "Audit",
  "ai-analysis": "AI analysis",
  architecture: "Architecture",
  "system-design": "System design",
  "code-review": "Code review",
  bundle: "Bundle",
  memory: "Memory",
  runtime: "Runtime",
  deps: "Dependencies",
  security: "Security",
  css: "CSS",
};
const KIND_HREF: Record<ReportKind, string> = {
  audit: "/audit",
  "ai-analysis": "/audit",
  architecture: "/architecture",
  "system-design": "/system-design",
  "code-review": "/review",
  bundle: "/bundle",
  memory: "/memory",
  runtime: "/audit",
  deps: "/bundle",
  security: "/audit",
  css: "/audit",
};

function fmtWhen(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

function Kpi({ label, value, hint }: { label: string; value: string; hint?: React.ReactNode }) {
  return (
    <div className="tile p-4">
      <p className="text-faint font-mono text-[10px] tracking-wider uppercase">{label}</p>
      <p className="text-ink mt-1.5 font-mono text-2xl font-semibold tabular-nums">{value}</p>
      {hint ? <div className="mt-1 text-xs">{hint}</div> : null}
    </div>
  );
}

export function Dashboard() {
  const m = useDashboardMetrics();
  const [selectedUrl, setSelectedUrl] = useState<string | null>(null);
  const url = selectedUrl ?? m.trackedUrls[0] ?? null;
  const series = url ? m.seriesByUrl[url] : [];

  const empty = m.totalReports === 0 && m.totalAudits === 0;

  if (empty) {
    return (
      <div className="panel">
        <EmptyState
          icon={LayoutDashboard}
          title="Your observatory is empty"
          description="Run an audit or any tool — trends, KPIs, and recent activity appear here as you generate reports."
          action={{ label: "Go to Audit", href: "/audit" }}
        />
      </div>
    );
  }

  const maxKind = Math.max(1, ...m.byKind.map((k) => k.count));
  const perfDeltaNode =
    m.perfDelta == null ? (
      <span className="text-faint inline-flex items-center gap-1">
        <Minus className="size-3" /> first run
      </span>
    ) : m.perfDelta >= 0 ? (
      <span className="text-good inline-flex items-center gap-1">
        <ArrowUp className="size-3" /> +{m.perfDelta} vs prev
      </span>
    ) : (
      <span className="text-bad inline-flex items-center gap-1">
        <ArrowDown className="size-3" /> {m.perfDelta} vs prev
      </span>
    );

  const tokenPct = m.budget > 0 ? Math.min(100, Math.round((m.tokens / m.budget) * 100)) : null;

  return (
    <div className="min-w-0 space-y-4 sm:space-y-6">
      {/* KPI row */}
      <div className="grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi label="Reports saved" value={String(m.totalReports)} />
        <Kpi label="Audits run" value={String(m.totalAudits)} />
        <Kpi
          label="Latest performance"
          value={m.latest ? String(m.latest.performance) : "—"}
          hint={m.latest ? perfDeltaNode : null}
        />
        <Kpi
          label="Gemini tokens"
          value={m.tokens.toLocaleString()}
          hint={
            tokenPct != null ? (
              <span className="text-faint">{tokenPct}% of budget</span>
            ) : (
              <span className="text-faint">{m.calls} calls</span>
            )
          }
        />
      </div>

      {/* Engines — compact inline strip, not a full panel */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-faint font-mono text-[10px] tracking-[0.16em] uppercase">Engines</span>
        <StatusPill tone={m.engines.pagespeed ? "good" : "warn"}>
          PageSpeed {m.engines.pagespeed ? "connected" : "no key"}
        </StatusPill>
        <StatusPill tone={m.engines.gemini ? "good" : "warn"}>
          Gemini {m.engines.gemini ? "connected" : "no key"}
        </StatusPill>
        <StatusPill tone={m.engines.github ? "good" : "neutral"}>
          GitHub {m.engines.github ? "connected" : "optional"}
        </StatusPill>
      </div>

      {/* Trends */}
      <div className="grid min-w-0 gap-4 sm:gap-6 xl:grid-cols-2">
        <SectionPanel title="Lighthouse scores" eyebrow={url ? `Trend · ${url}` : "Trend"}>
          {m.trackedUrls.length > 1 ? (
            <select
              value={url ?? ""}
              onChange={(e) => setSelectedUrl(e.target.value)}
              className="border-line bg-surface text-ink mb-3 h-8 rounded-md border px-2 font-mono text-xs"
              aria-label="Select URL"
            >
              {m.trackedUrls.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          ) : null}
          {series.length >= 2 ? (
            <ScoreTrend points={series} />
          ) : (
            <p className="text-muted text-sm">Run this URL again to plot a trend (need ≥2 audits).</p>
          )}
        </SectionPanel>

        <SectionPanel title="Core Web Vitals" eyebrow={url ? `Trend · ${url}` : "Trend"}>
          {series.length >= 2 ? (
            <VitalsTrend points={series} />
          ) : (
            <p className="text-muted text-sm">Vitals trend appears after 2+ audits of the same URL.</p>
          )}
        </SectionPanel>
      </div>

      {/* Distribution + recent activity */}
      <div className="grid min-w-0 gap-4 sm:gap-6 xl:grid-cols-2">
        <SectionPanel title="Reports by type" eyebrow="Distribution">
          {m.byKind.length === 0 ? (
            <p className="text-muted text-sm">No reports yet.</p>
          ) : (
            <div className="space-y-2.5">
              {m.byKind.map((k) => (
                <div key={k.kind} className="min-w-0">
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="text-muted">{KIND_LABEL[k.kind]}</span>
                    <span className="text-faint font-mono">{k.count}</span>
                  </div>
                  <div className="bg-fill h-1.5 overflow-hidden rounded-full">
                    <div
                      className="from-accent-dim to-accent h-full rounded-full bg-gradient-to-r"
                      style={{ width: `${(k.count / maxKind) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </SectionPanel>

        <SectionPanel title="Recent activity" eyebrow="Last 8 reports">
          {m.recent.length === 0 ? (
            <p className="text-muted text-sm">Nothing yet.</p>
          ) : (
            <ul className="divide-line-soft divide-y">
              {m.recent.map((r) => (
                <li key={r.id} className="flex min-w-0 items-center justify-between gap-3 py-2">
                  <Link href={KIND_HREF[r.kind]} className="group flex min-w-0 items-center gap-2">
                    <StatusPill>{KIND_LABEL[r.kind]}</StatusPill>
                    <span className="text-ink group-hover:text-accent min-w-0 truncate text-sm">
                      {r.title}
                    </span>
                  </Link>
                  <span className="text-faint shrink-0 text-xs">{fmtWhen(r.createdAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </SectionPanel>
      </div>

      <RunHistoryPanel />
    </div>
  );
}
