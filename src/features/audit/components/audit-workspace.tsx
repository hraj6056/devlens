"use client";

import { useEffect, useMemo, useRef } from "react";
import dynamic from "next/dynamic";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MetricRing } from "@/src/components/dashboard/metric-ring";
import { SectionPanel } from "@/src/components/dashboard/section-panel";
import { StatusPill } from "@/src/components/dashboard/status-pill";
import { CruxPanel } from "@/src/features/crux/crux-panel";
import { useCrux } from "@/src/features/crux/use-crux";
import { useArchiveReport } from "@/src/features/history/archive";
import { useMetricsLog } from "@/src/features/history/metrics-log";
import { useHistoryStore } from "@/src/features/history/store";
import { useAudit } from "../hooks/use-audit";
import { auditUrlSchema } from "../schema";
import { ReportExport } from "@/src/lib/report-export";
import { auditReportToMarkdown } from "../markdown";
import { findReport, useAuditStore } from "../store";
import type { AuditStrategy } from "../types";
import { Onboarding } from "./onboarding";
import { RenderBlockingPanel } from "./render-blocking-panel";

// recharts is heavy — lazy-load it (and only on the dashboard, after an audit).
const VitalsChart = dynamic(() => import("./vitals-chart").then((m) => m.VitalsChart), {
  ssr: false,
  loading: () => <div className="skeleton h-40 rounded-md" aria-hidden />,
});

export function AuditWorkspace() {
  const url = useAuditStore((state) => state.url);
  const strategy = useAuditStore((state) => state.strategy);
  const setUrl = useAuditStore((state) => state.setUrl);
  const setStrategy = useAuditStore((state) => state.setStrategy);
  const runNonce = useAuditStore((state) => state.runNonce);

  const entries = useHistoryStore((state) => state.entries);
  const addToHistory = useHistoryStore((state) => state.add);
  const recordMetric = useMetricsLog((state) => state.record);

  const audit = useAudit();
  const { mutate } = audit;

  // The report shown is derived from the current target (url + strategy) and saved
  // history — so changing the URL/device surfaces that target's last report, and a
  // half-typed/unseen URL shows nothing.
  const report = useMemo(() => findReport(entries, url, strategy), [entries, url, strategy]);

  // CrUX field data for the shown target (cached; the CruxPanel reuses this query).
  const crux = useCrux(report?.url ?? null, report?.strategy ?? "mobile");

  // Auto-save to the local report archive whenever a report is shown.
  useArchiveReport(
    report
      ? {
          id: `audit:${report.url}@${report.strategy}`,
          kind: "audit",
          title: report.url,
          subtitle: `${report.strategy} · perf ${report.scores.find((s) => s.key === "performance")?.value ?? 0}`,
          markdown: auditReportToMarkdown(report, crux.data),
          meta: { url: report.url, strategy: report.strategy },
        }
      : null,
  );

  // Persist completed audits; the derived report then reflects the new run.
  // Also append a numeric point to the metrics log for dashboard trends (real
  // runs only — onboarding samples call addToHistory directly, not this effect).
  useEffect(() => {
    if (audit.data) {
      addToHistory(audit.data);
      recordMetric(audit.data);
    }
  }, [audit.data, addToHistory, recordMetric]);

  // History "Re-run" bumps runNonce — fire an audit for the (now-updated) target.
  const lastNonce = useRef(0);
  useEffect(() => {
    if (runNonce === lastNonce.current) return;
    lastNonce.current = runNonce;
    const { url: u, strategy: s } = useAuditStore.getState();
    const parsed = auditUrlSchema.safeParse(u);
    if (parsed.success) mutate({ url: parsed.data, strategy: s });
  }, [runNonce, mutate]);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = auditUrlSchema.safeParse(url);
    if (parsed.success) mutate({ url: parsed.data, strategy });
  }

  const urlValid = auditUrlSchema.safeParse(url).success;
  const showUrlError = url.trim().length > 0 && !urlValid;

  return (
    <div className="min-w-0 space-y-4 sm:space-y-6">
      {/* Hero / control bar */}
      <div className="panel relative min-w-0 overflow-hidden p-5 sm:p-6">
        <div
          className="pointer-events-none absolute -top-24 -right-16 size-56 rounded-full opacity-60"
          style={{ background: "radial-gradient(closest-side, var(--accent-glow), transparent)" }}
        />
        <div className="relative grid min-w-0 gap-5 2xl:grid-cols-[minmax(0,1fr)_320px] 2xl:items-end">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-faint font-mono text-[10px] font-medium tracking-[0.16em] uppercase">
                Current target
              </span>
              {report ? (
                <StatusPill tone={report.source === "live" ? "good" : "neutral"}>
                  {report.source === "live" ? "● Live PageSpeed" : "○ Stub data"}
                </StatusPill>
              ) : null}
            </div>
            <h2 className="font-display text-ink mt-2 text-2xl font-semibold tracking-tight wrap-break-word sm:text-3xl">
              {url.trim() || "Run your first audit"}
            </h2>
            <p className="text-muted mt-2 max-w-xl text-sm leading-6 wrap-break-word">
              One workspace for frontend audits, AI explanations, optimization plans, and report history.
            </p>
          </div>

          <form className="flex min-w-0 flex-col gap-2.5" onSubmit={handleSubmit}>
            <label
              className="text-faint font-mono text-[10px] font-medium tracking-[0.16em] uppercase"
              htmlFor="audit-url"
            >
              Audit URL
            </label>
            <Input
              id="audit-url"
              className="h-10"
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              type="text"
              inputMode="url"
              aria-invalid={showUrlError}
              placeholder="https://example.com"
            />
            <div className="flex items-center gap-2">
              <Select value={strategy} onValueChange={(value) => setStrategy(value as AuditStrategy)}>
                <SelectTrigger
                  aria-label="Strategy"
                  className="h-10 w-auto shrink-0 capitalize"
                  data-size="default"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="mobile">Mobile</SelectItem>
                  <SelectItem value="desktop">Desktop</SelectItem>
                </SelectContent>
              </Select>
              <Button type="submit" disabled={audit.isPending || !urlValid} className="h-10 flex-1">
                {audit.isPending ? "Running Lighthouse…" : "Run audit"}
              </Button>
            </div>
            {showUrlError ? (
              <p className="text-bad text-xs">Enter a valid http(s) URL (public host).</p>
            ) : null}
          </form>
        </div>
      </div>

      {audit.isError ? (
        <div className="animate-rise border-bad/30 bg-bad/10 text-bad rounded-xl border p-4 text-sm font-medium">
          {audit.error instanceof Error ? audit.error.message : "Audit failed"}
        </div>
      ) : null}

      {audit.isPending ? (
        <AuditSkeleton />
      ) : report ? (
        <div className="space-y-4 sm:space-y-6">
          <div className="flex items-center justify-between gap-3">
            <span className="text-faint font-mono text-[10px] tracking-[0.16em] uppercase">
              Export report
            </span>
            <ReportExport
              markdown={auditReportToMarkdown(report, crux.data)}
              filename={`devlens-audit-${report.strategy}.md`}
            />
          </div>
          <section
            className="grid min-w-0 gap-3 sm:gap-4 md:grid-cols-2 2xl:grid-cols-4"
            aria-label="Audit scores"
          >
            {report.scores.map((score, index) => (
              <div key={score.key} className="animate-rise" style={{ animationDelay: `${index * 60}ms` }}>
                <MetricRing score={score} />
              </div>
            ))}
          </section>

          <div className="grid min-w-0 gap-4 sm:gap-6 xl:grid-cols-2">
            <SectionPanel title="Core Web Vitals" eyebrow="Normalized report">
              <div className="grid min-w-0 gap-3 sm:grid-cols-2">
                {report.vitals.map((vital) => (
                  <div key={vital.label} className="tile min-w-0 p-3.5">
                    <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
                      <p className="text-muted font-mono text-xs font-medium tracking-wide">{vital.label}</p>
                      <StatusPill
                        tone={vital.status === "Good" ? "good" : vital.status === "Poor" ? "warn" : "neutral"}
                      >
                        {vital.status}
                      </StatusPill>
                    </div>
                    <p className="text-ink mt-3 font-mono text-xl font-semibold tabular-nums">
                      {vital.value}
                    </p>
                  </div>
                ))}
              </div>
            </SectionPanel>

            <SectionPanel title="Performance Timeline" eyebrow="Budget pressure">
              <VitalsChart points={report.timeline} />
            </SectionPanel>
          </div>

          <SectionPanel title="Optimization Opportunities" eyebrow="Actionable Lighthouse output">
            {report.opportunities.length === 0 ? (
              <p className="text-muted text-sm">
                No significant opportunities found — this page is in great shape.
              </p>
            ) : (
              <div className="divide-line-soft divide-y">
                {report.opportunities.map((opportunity) => (
                  <article
                    key={opportunity.title}
                    className="grid min-w-0 gap-4 py-4 first:pt-0 last:pb-0 lg:grid-cols-[minmax(0,1fr)_110px_110px]"
                  >
                    <div className="min-w-0">
                      <div className="flex min-w-0 flex-wrap items-center gap-2">
                        <h3 className="text-ink min-w-0 font-medium wrap-break-word">{opportunity.title}</h3>
                        <StatusPill tone={opportunity.priority === "High" ? "warn" : "neutral"}>
                          {opportunity.priority}
                        </StatusPill>
                      </div>
                      <p className="text-muted mt-1.5 text-sm leading-6">{opportunity.fix}</p>
                      {opportunity.resources.length > 0 ? (
                        <ul className="mt-2 space-y-1">
                          {opportunity.resources.map((resource, i) => (
                            <li key={`${resource.url}-${i}`} className="flex min-w-0 items-baseline gap-2">
                              <span
                                className="text-faint min-w-0 truncate font-mono text-xs"
                                title={resource.url}
                              >
                                {resource.url}
                              </span>
                              {resource.detail ? (
                                <span className="text-warn shrink-0 font-mono text-[10px]">
                                  {resource.detail}
                                </span>
                              ) : null}
                            </li>
                          ))}
                        </ul>
                      ) : null}
                    </div>
                    <div>
                      <p className="text-faint font-mono text-[10px] font-medium tracking-wider uppercase">
                        Savings
                      </p>
                      <p className="text-accent mt-1 font-mono font-semibold">{opportunity.savings}</p>
                    </div>
                    <div>
                      <p className="text-faint font-mono text-[10px] font-medium tracking-wider uppercase">
                        Resources
                      </p>
                      <p className="text-ink mt-1 font-mono font-semibold tabular-nums">
                        {opportunity.affectedResources}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </SectionPanel>

          <CruxPanel url={report.url} strategy={report.strategy} />

          {report.diagnostics ? <RenderBlockingPanel diagnostics={report.diagnostics} /> : null}
        </div>
      ) : (
        <Onboarding />
      )}
    </div>
  );
}

function AuditSkeleton() {
  return (
    <div className="space-y-4 sm:space-y-6" aria-hidden>
      <div className="grid gap-3 sm:gap-4 md:grid-cols-2 2xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="skeleton border-line h-24 rounded-xl border" />
        ))}
      </div>
      <div className="grid gap-4 sm:gap-6 xl:grid-cols-2">
        <div className="skeleton border-line h-56 rounded-xl border" />
        <div className="skeleton border-line h-56 rounded-xl border" />
      </div>
      <div className="skeleton border-line h-64 rounded-xl border" />
    </div>
  );
}
