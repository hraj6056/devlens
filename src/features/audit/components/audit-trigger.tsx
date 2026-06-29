"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SectionPanel } from "@/src/components/dashboard/section-panel";
import { StatusPill } from "@/src/components/dashboard/status-pill";
import type { RuntimeAuditPayload } from "@devlens/schema/runtime";

type Summary = { unusedKB: number; a11yViolations: number; heapMB: number; memoryHotspots: number };
type State = { phase: "idle" | "running" | "done" | "error"; msg?: string; result?: Summary };

function summarize(p: RuntimeAuditPayload): Summary {
  return {
    unusedKB: Math.round(p.totalUnusedBytes / 1024),
    a11yViolations: p.accessibility.violations.length,
    heapMB: Math.round(p.heap.jsHeapUsed / 1024 / 1024),
    memoryHotspots: p.memoryHotspots?.length ?? 0,
  };
}

/**
 * On-demand audit trigger — Studio is otherwise read-only (renders committed ledgers).
 * Calls /api/audit-runner directly (Node runtime, maxDuration 60, @sparticuz/chromium,
 * auditUrlSchema SSRF guard). NOTE: the durable Workflow-SDK path was tried first but the
 * heavy synchronous headless audit blows past the workflow replay budget (240s) — the SDK
 * suits short steps + long waits (the remediation agent), not one long browser step.
 */
export function AuditTrigger() {
  const [url, setUrl] = useState("https://");
  const [state, setState] = useState<State>({ phase: "idle" });

  async function run() {
    setState({ phase: "running", msg: "auditing…" });
    try {
      const res = await fetch("/api/audit-runner", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const data = await res.json();
      if (!res.ok) return setState({ phase: "error", msg: data.error ?? "audit failed" });
      setState({ phase: "done", result: summarize(data as RuntimeAuditPayload) });
    } catch {
      setState({ phase: "error", msg: "could not reach the audit endpoint" });
    }
  }

  const running = state.phase === "running";

  return (
    <SectionPanel title="Run audit" eyebrow="On-demand · headless">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <Input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://example.com"
            className="h-9 max-w-sm font-mono text-sm"
            aria-label="URL to audit"
            disabled={running}
          />
          <Button type="button" onClick={run} disabled={running || !/^https:\/\/.+/.test(url)}>
            {running ? "Auditing…" : "Run audit"}
          </Button>
          {running ? <StatusPill tone="neutral">{state.msg}</StatusPill> : null}
          {state.phase === "error" ? <StatusPill tone="warn">{state.msg}</StatusPill> : null}
          {state.phase === "done" ? <StatusPill tone="good">done</StatusPill> : null}
        </div>

        <p className="text-faint text-xs leading-5">
          Runs a live headless audit (coverage · a11y · heap) server-side. Up to ~60s; SSRF-guarded.
        </p>

        {state.phase === "done" && state.result ? (
          <div className="grid min-w-0 grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: "Unused JS", value: `${state.result.unusedKB} KB` },
              { label: "A11y issues", value: String(state.result.a11yViolations) },
              { label: "JS heap", value: `${state.result.heapMB} MB` },
              { label: "Mem hotspots", value: String(state.result.memoryHotspots) },
            ].map((s) => (
              <div key={s.label} className="tile p-3">
                <p className="text-faint text-[10px] font-semibold tracking-wider uppercase">{s.label}</p>
                <p className="text-ink mt-1 font-mono text-lg font-semibold tabular-nums">{s.value}</p>
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </SectionPanel>
  );
}
