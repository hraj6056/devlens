"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MetricRing } from "@/src/components/dashboard/metric-ring";
import { SectionPanel } from "@/src/components/dashboard/section-panel";
import { StatusPill } from "@/src/components/dashboard/status-pill";
import { useHistoryStore } from "@/src/features/history/store";
import { useAudit } from "../hooks/use-audit";
import { useAuditStore } from "../store";
import type { AuditStrategy } from "../types";

// recharts is heavy — lazy-load it (and only on the dashboard, after an audit).
const VitalsChart = dynamic(() => import("./vitals-chart").then((m) => m.VitalsChart), {
  ssr: false,
  loading: () => <div className="skeleton h-40 rounded-md" aria-hidden />,
});

const DEFAULT_URL = "https://example.com";

export function AuditWorkspace() {
  const [url, setUrl] = useState(DEFAULT_URL);
  const [strategy, setStrategy] = useState<AuditStrategy>("mobile");
  const audit = useAudit();
  const { mutate } = audit;

  // The displayed report lives in the store so other islands (AI panel, history "view") can drive it.
  const report = useAuditStore((state) => state.report);
  const setReport = useAuditStore((state) => state.setReport);
  const request = useAuditStore((state) => state.request);
  const addToHistory = useHistoryStore((state) => state.add);

  // On a successful audit, publish the report and save it to history.
  useEffect(() => {
    if (!audit.data) return;
    setReport(audit.data);
    addToHistory(audit.data);
  }, [audit.data, setReport, addToHistory]);

  // External re-run requests (e.g. from history) drive the form and trigger a fetch.
  const lastNonce = useRef(0);
  useEffect(() => {
    if (!request || request.nonce === lastNonce.current) return;
    lastNonce.current = request.nonce;
    setUrl(request.url);
    setStrategy(request.strategy);
    mutate({ url: request.url, strategy: request.strategy });
  }, [request, mutate]);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    mutate({ url, strategy });
  }

  return (
    <div className="min-w-0 space-y-4 sm:space-y-6">
      {/* Hero / control bar */}
      <div className="panel relative min-w-0 overflow-hidden p-5 sm:p-6">
        <div
          className="pointer-events-none absolute -top-24 -right-16 size-56 rounded-full opacity-60"
          style={{ background: "radial-gradient(closest-side, rgba(197,246,78,0.12), transparent)" }}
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
            <h2 className="font-display text-ink mt-2 text-2xl font-semibold tracking-tight break-words sm:text-3xl">
              {report?.url ?? "Run your first audit"}
            </h2>
            <p className="text-muted mt-2 max-w-xl text-sm leading-6 break-words">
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
              type="url"
              required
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
              <Button type="submit" disabled={audit.isPending} className="h-10 flex-1">
                {audit.isPending ? "Running Lighthouse…" : "Run audit"}
              </Button>
            </div>
          </form>
        </div>
      </div>

      {audit.isError ? (
        <div className="animate-rise border-bad/30 bg-bad/10 text-bad rounded-xl border p-4 text-sm font-medium">
          {audit.error instanceof Error ? audit.error.message : "Audit failed"}
        </div>
      ) : null}

      {audit.isPending && !report ? (
        <AuditSkeleton />
      ) : report ? (
        <div className="space-y-4 sm:space-y-6">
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
                        <h3 className="text-ink min-w-0 font-medium break-words">{opportunity.title}</h3>
                        <StatusPill tone={opportunity.priority === "High" ? "warn" : "neutral"}>
                          {opportunity.priority}
                        </StatusPill>
                      </div>
                      <p className="text-muted mt-1.5 text-sm leading-6">{opportunity.fix}</p>
                      {opportunity.resources.length > 0 ? (
                        <ul className="mt-2 space-y-1">
                          {opportunity.resources.map((resource) => (
                            <li key={resource.url} className="flex min-w-0 items-baseline gap-2">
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
        </div>
      ) : (
        <EmptyState />
      )}
    </div>
  );
}

function EmptyState() {
  return (
    <div className="panel flex flex-col items-center justify-center px-6 py-16 text-center">
      <div className="border-accent/30 bg-accent/10 grid size-14 place-items-center rounded-2xl border">
        <Search className="text-accent size-7" strokeWidth={1.6} />
      </div>
      <h3 className="font-display text-ink mt-4 text-lg font-semibold">Ready when you are</h3>
      <p className="text-muted mt-1.5 max-w-sm text-sm leading-6">
        Enter a URL above and run an audit. Scores, Core Web Vitals, opportunities, and an AI breakdown appear
        here.
      </p>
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
