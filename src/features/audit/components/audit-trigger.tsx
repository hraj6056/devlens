"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SectionPanel } from "@/src/components/dashboard/section-panel";
import { StatusPill } from "@/src/components/dashboard/status-pill";

type Summary = {
  url: string;
  unusedKB: number;
  a11yViolations: number;
  heapMB: number;
  memoryHotspots: number;
};
type Phase = "idle" | "running" | "done" | "error";
type State = { phase: Phase; msg?: string; result?: Summary };

const POLL_MS = 1500;
const MAX_POLLS = 80; // ~2 min ceiling

/**
 * PROTOTYPE — triggers the durable audit workflow (POST /api/audit/workflow) and polls its
 * status until the steps complete, then renders the summary. Makes Studio interactive (it's
 * otherwise read-only). Runs against a server-side headless browser, so it needs a deploy with
 * the Workflow SDK + chromium runtime — not the static BYOK path.
 */
export function AuditTrigger() {
  const [url, setUrl] = useState("https://");
  const [state, setState] = useState<State>({ phase: "idle" });
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => clearTimeout(timer.current ?? undefined), []);

  function poll(runId: string, tries = 0) {
    timer.current = setTimeout(async () => {
      try {
        const res = await fetch(`/api/audit/workflow?runId=${encodeURIComponent(runId)}`);
        const data = await res.json();
        if (data.status === "completed") return setState({ phase: "done", result: data.result });
        if (data.status === "failed" || data.status === "cancelled")
          return setState({ phase: "error", msg: `workflow ${data.status}` });
        if (tries >= MAX_POLLS) return setState({ phase: "error", msg: "timed out" });
        setState({ phase: "running", msg: data.status ?? "running" });
        poll(runId, tries + 1);
      } catch {
        setState({ phase: "error", msg: "status poll failed" });
      }
    }, POLL_MS);
  }

  async function run() {
    setState({ phase: "running", msg: "starting" });
    try {
      const res = await fetch("/api/audit/workflow", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const data = await res.json();
      if (!res.ok) return setState({ phase: "error", msg: data.error ?? "failed to start" });
      poll(data.runId);
    } catch {
      setState({ phase: "error", msg: "could not reach the workflow endpoint" });
    }
  }

  const running = state.phase === "running";

  return (
    <SectionPanel title="Run audit" eyebrow="Durable workflow · on-demand">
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
            {running ? "Running…" : "Run audit"}
          </Button>
          {state.phase === "running" ? <StatusPill tone="neutral">{state.msg}</StatusPill> : null}
          {state.phase === "error" ? <StatusPill tone="warn">{state.msg}</StatusPill> : null}
          {state.phase === "done" ? <StatusPill tone="good">done</StatusPill> : null}
        </div>

        <p className="text-faint text-xs leading-5">
          Triggers the server-side durable workflow (retry/observe/resume per step). Prototype — coarse https
          validation only.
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
