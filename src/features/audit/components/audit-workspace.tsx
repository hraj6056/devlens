"use client";

import { useEffect, useRef, useState } from "react";
import { BarList } from "@/src/components/dashboard/bar-list";
import { MetricRing } from "@/src/components/dashboard/metric-ring";
import { SectionPanel } from "@/src/components/dashboard/section-panel";
import { StatusPill } from "@/src/components/dashboard/status-pill";
import { useHistoryStore } from "@/src/features/history/store";
import { useAudit } from "../hooks/use-audit";
import { useAuditStore } from "../store";
import type { AuditStrategy } from "../types";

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

  // Auto-run once on first load so the dashboard isn't empty — but skip if a
  // report already exists in the store (e.g. returning from another page).
  const didRun = useRef(false);
  useEffect(() => {
    if (didRun.current || report) return;
    didRun.current = true;
    mutate({ url: DEFAULT_URL, strategy: "mobile" });
  }, [mutate, report]);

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
      <div className="min-w-0 rounded-lg border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="grid min-w-0 gap-5 2xl:grid-cols-[minmax(0,1fr)_minmax(220px,280px)] 2xl:items-end">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-medium text-slate-500">Current target</p>
              {report ? (
                <StatusPill tone={report.source === "live" ? "good" : "neutral"}>
                  {report.source === "live" ? "Live PageSpeed" : "Stub data"}
                </StatusPill>
              ) : null}
            </div>
            <h2 className="mt-2 text-2xl font-semibold tracking-normal break-words text-slate-950 sm:text-3xl">
              {report?.url ?? url}
            </h2>
            <p className="mt-3 max-w-2xl text-sm leading-6 break-words text-slate-600">
              A unified workspace for frontend audits, AI explanations, optimization plans, and report
              history.
            </p>
          </div>
          <form className="flex min-w-0 flex-col gap-2" onSubmit={handleSubmit}>
            <label className="text-sm font-medium text-slate-700" htmlFor="audit-url">
              Audit URL
            </label>
            <input
              id="audit-url"
              className="h-10 w-full max-w-full min-w-0 rounded-md border border-slate-300 px-3 text-sm ring-teal-600 outline-none focus:ring-2"
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              type="url"
              required
            />
            <div className="flex items-center gap-2">
              <select
                aria-label="Strategy"
                className="h-10 rounded-md border border-slate-300 px-2 text-sm ring-teal-600 outline-none focus:ring-2"
                value={strategy}
                onChange={(event) => setStrategy(event.target.value as AuditStrategy)}
              >
                <option value="mobile">Mobile</option>
                <option value="desktop">Desktop</option>
              </select>
              <button
                type="submit"
                disabled={audit.isPending}
                className="h-10 flex-1 rounded-md bg-teal-700 px-3 text-sm font-semibold text-white shadow-sm hover:bg-teal-800 disabled:opacity-60"
              >
                {audit.isPending ? "Running…" : "Run audit"}
              </button>
            </div>
          </form>
        </div>
      </div>

      {audit.isError ? (
        <div className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-700">
          {audit.error instanceof Error ? audit.error.message : "Audit failed"}
        </div>
      ) : null}

      {audit.isPending && !report ? (
        <AuditSkeleton />
      ) : report ? (
        <>
          <section
            className="grid min-w-0 gap-3 sm:gap-4 md:grid-cols-2 2xl:grid-cols-4"
            aria-label="Audit scores"
          >
            {report.scores.map((score) => (
              <MetricRing key={score.key} score={score} />
            ))}
          </section>

          <div className="grid min-w-0 gap-4 sm:gap-6 xl:grid-cols-2">
            <SectionPanel title="Core Web Vitals" eyebrow="Normalized report model">
              <div className="grid min-w-0 gap-3 sm:grid-cols-2">
                {report.vitals.map((vital) => (
                  <div key={vital.label} className="min-w-0 rounded-md border border-slate-200 p-4">
                    <div className="flex min-w-0 flex-wrap items-center gap-2">
                      <p className="min-w-0 text-sm font-semibold text-slate-700">{vital.label}</p>
                      <StatusPill
                        tone={vital.status === "Good" ? "good" : vital.status === "Poor" ? "warn" : "neutral"}
                      >
                        {vital.status}
                      </StatusPill>
                    </div>
                    <p className="mt-4 text-2xl font-semibold text-slate-950">{vital.value}</p>
                  </div>
                ))}
              </div>
            </SectionPanel>

            <SectionPanel title="Performance Timeline" eyebrow="Budget pressure">
              <BarList points={report.timeline} />
            </SectionPanel>
          </div>

          <SectionPanel title="Optimization Opportunities" eyebrow="Actionable Lighthouse output">
            {report.opportunities.length === 0 ? (
              <p className="text-sm text-slate-600">No significant opportunities found. Nice.</p>
            ) : (
              <div className="divide-y divide-slate-200">
                {report.opportunities.map((opportunity) => (
                  <article
                    key={opportunity.title}
                    className="grid min-w-0 gap-4 py-4 first:pt-0 last:pb-0 lg:grid-cols-[minmax(0,1fr)_120px_120px]"
                  >
                    <div className="min-w-0">
                      <div className="flex min-w-0 flex-wrap items-center gap-2">
                        <h3 className="min-w-0 font-semibold break-words text-slate-950">
                          {opportunity.title}
                        </h3>
                        <StatusPill tone={opportunity.priority === "High" ? "warn" : "neutral"}>
                          {opportunity.priority}
                        </StatusPill>
                      </div>
                      <p className="mt-2 text-sm leading-6 text-slate-600">{opportunity.fix}</p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-slate-500 uppercase">Savings</p>
                      <p className="mt-1 font-semibold text-slate-950">{opportunity.savings}</p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-slate-500 uppercase">Resources</p>
                      <p className="mt-1 font-semibold text-slate-950">{opportunity.affectedResources}</p>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </SectionPanel>
        </>
      ) : null}
    </div>
  );
}

function AuditSkeleton() {
  return (
    <div className="space-y-4 sm:space-y-6" aria-hidden>
      <div className="grid gap-3 sm:gap-4 md:grid-cols-2 2xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="h-28 animate-pulse rounded-lg border border-slate-200 bg-white" />
        ))}
      </div>
      <div className="grid gap-4 sm:gap-6 xl:grid-cols-2">
        <div className="h-56 animate-pulse rounded-lg border border-slate-200 bg-white" />
        <div className="h-56 animate-pulse rounded-lg border border-slate-200 bg-white" />
      </div>
      <div className="h-64 animate-pulse rounded-lg border border-slate-200 bg-white" />
    </div>
  );
}
