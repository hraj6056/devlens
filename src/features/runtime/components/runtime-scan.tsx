"use client";

import { useEffect, useState } from "react";
import { ScanSearch } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SectionPanel } from "@/src/components/dashboard/section-panel";
import { StatusPill } from "@/src/components/dashboard/status-pill";
import { useAuditStore } from "@/src/features/audit/store";
import { useArchiveReport } from "@/src/features/history/archive";
import { ReportExport } from "@/src/lib/report-export";
import { useCachedResult, useToolCache } from "@/src/lib/tool-cache";
import { runtimeAuditToMarkdown } from "../markdown";
import { useRuntimeAudit } from "../use-runtime-audit";
import type { AxeImpact, RuntimeAuditPayload } from "@devlens/schema/runtime";

const kb = (b: number) => `${Math.round(b / 1024)} KB`;

function impactTone(i: AxeImpact): "warn" | "neutral" | "good" {
  return i === "critical" || i === "serious" ? "warn" : "neutral";
}

export function RuntimeScan() {
  const targetUrl = useAuditStore((s) => s.url);
  const [url, setUrl] = useState("");
  const runtime = useRuntimeAudit();
  // Persist + restore across tab switches / navigation (mutation state is local).
  const cached = useCachedResult<RuntimeAuditPayload>("runtime", targetUrl);
  const result = runtime.data ?? cached;
  useEffect(() => {
    if (runtime.data) useToolCache.getState().save(`runtime:${runtime.data.url}`, runtime.data);
  }, [runtime.data]);
  const effectiveUrl = url.trim() || targetUrl;

  useArchiveReport(
    result
      ? {
          id: `runtime:${result.url}`,
          kind: "runtime",
          title: result.url,
          subtitle: `${result.accessibility.violations.length} a11y · ${kb(result.totalUnusedBytes)} unused`,
          markdown: runtimeAuditToMarkdown(result),
        }
      : null,
  );

  return (
    <SectionPanel title="Runtime Scan" eyebrow="Headless Chrome · a11y + real coverage">
      <div className="space-y-4">
        <p className="text-muted text-sm leading-6">
          Runs the page in headless Chrome to find{" "}
          <strong className="text-ink">accessibility violations</strong> (element-level, beyond the Lighthouse
          score) and <strong className="text-ink">exact unused JS/CSS</strong> via DevTools coverage — ground
          truth, not an estimate.
        </p>

        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder={targetUrl || "https://example.com"}
            className="h-10"
            inputMode="url"
          />
          <Button
            onClick={() => runtime.mutate(effectiveUrl)}
            disabled={runtime.isPending || effectiveUrl.trim().length < 3}
            className="h-10 shrink-0"
          >
            <ScanSearch className="size-4" />
            {runtime.isPending ? "Scanning…" : "Run scan"}
          </Button>
        </div>

        {runtime.isError ? (
          <div className="border-bad/30 bg-bad/10 text-bad rounded-lg border p-3 text-sm font-medium">
            {runtime.error instanceof Error ? runtime.error.message : "Scan failed"}
          </div>
        ) : null}

        {result ? (
          <div className="space-y-4">
            <ReportExport
              markdown={runtimeAuditToMarkdown(result)}
              filename={`devlens-runtime-${result.url.replace(/[^a-z0-9]+/gi, "-").slice(0, 40)}.md`}
            />

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="tile p-3">
                <p className="text-faint text-[10px] font-semibold tracking-wider uppercase">
                  A11y violations
                </p>
                <p
                  className={`mt-1 font-mono text-lg font-semibold ${result.accessibility.violations.length ? "text-warn" : "text-good"}`}
                >
                  {result.accessibility.violations.length}
                </p>
              </div>
              <div className="tile p-3">
                <p className="text-faint text-[10px] font-semibold tracking-wider uppercase">Unused code</p>
                <p className="text-ink mt-1 font-mono text-lg font-semibold">{kb(result.totalUnusedBytes)}</p>
              </div>
              <div className="tile p-3">
                <p className="text-faint text-[10px] font-semibold tracking-wider uppercase">JS heap</p>
                <p className="text-ink mt-1 font-mono text-lg font-semibold">{kb(result.heap.jsHeapUsed)}</p>
              </div>
            </div>

            {result.accessibility.violations.length > 0 ? (
              <div>
                <h3 className="text-faint text-xs font-semibold uppercase">Accessibility violations</h3>
                <ul className="mt-2 space-y-2">
                  {result.accessibility.violations.map((v) => (
                    <li key={v.id} className="border-line rounded-md border p-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusPill tone={impactTone(v.impact)}>{v.impact ?? "n/a"}</StatusPill>
                        <span className="text-ink min-w-0 font-mono text-xs font-semibold">{v.id}</span>
                        <span className="text-faint text-xs">{v.count} node(s)</span>
                      </div>
                      <p className="text-muted mt-1.5 text-sm leading-6">{v.help}</p>
                      {v.selectors.length ? (
                        <p
                          className="text-faint mt-1 truncate font-mono text-[11px]"
                          title={v.selectors.join(", ")}
                        >
                          {v.selectors[0]}
                        </p>
                      ) : null}
                      <a
                        href={v.helpUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-accent mt-1 inline-block text-xs hover:underline"
                      >
                        How to fix →
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <p className="text-good text-sm">No WCAG A/AA violations found.</p>
            )}

            {result.coverage.length > 0 ? (
              <div>
                <h3 className="text-faint text-xs font-semibold uppercase">Unused code by file</h3>
                <ul className="divide-line-soft mt-2 divide-y">
                  {result.coverage.map((c, i) => (
                    <li
                      key={`${c.url}-${i}`}
                      className="flex min-w-0 items-center justify-between gap-3 py-2"
                    >
                      <span className="text-muted min-w-0 truncate font-mono text-xs" title={c.url}>
                        {c.url}
                      </span>
                      <span className="shrink-0 font-mono text-xs">
                        <span className="text-warn">{kb(c.unusedBytes)}</span>{" "}
                        <span className="text-faint">
                          / {kb(c.totalBytes)} · {c.unusedPct}%
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </SectionPanel>
  );
}
