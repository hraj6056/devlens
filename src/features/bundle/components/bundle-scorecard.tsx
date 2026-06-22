"use client";

import { useRef } from "react";
import { Package, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SectionPanel } from "@/src/components/dashboard/section-panel";
import { StatusPill } from "@/src/components/dashboard/status-pill";
import { useBundleAnalysis } from "../use-bundle-analysis";

/** Pulse-facing initial-JS budget. Over this, interactivity starts to suffer on mobile. */
const BUDGET_BYTES = 250 * 1024;
const kb = (b: number) => `${Math.round(b / 1024)} KB`;

/** Pulse surface for /bundle: a plain weight-vs-budget scorecard. No treemap, no graphs. */
export function BundleScorecard() {
  const { report, error, isAnalyzing, fileName, analyze } = useBundleAnalysis();
  const inputRef = useRef<HTMLInputElement>(null);

  const overBy = report ? report.initialBytes - BUDGET_BYTES : 0;
  const over = overBy > 0;

  return (
    <div className="min-w-0 space-y-4 sm:space-y-6">
      <SectionPanel title="Bundle budget" eyebrow="Pulse · is the app too heavy?">
        <div className="space-y-4">
          <p className="text-muted text-sm leading-6">
            Upload your build’s <code className="font-mono text-xs">stats.json</code> for a plain weight check
            against the {kb(BUDGET_BYTES)} initial-load budget. No graphs — just pass or fail.
          </p>
          <input
            ref={inputRef}
            type="file"
            accept=".json,application/json"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) analyze(f);
            }}
          />
          <Button onClick={() => inputRef.current?.click()} disabled={isAnalyzing} className="h-10">
            <Upload className="size-4" />
            {isAnalyzing ? "Analyzing…" : fileName ? `Re-upload (${fileName})` : "Upload stats.json"}
          </Button>
          {error ? (
            <div className="border-bad/30 bg-bad/10 text-bad rounded-lg border p-3 text-sm font-medium">
              {error}
            </div>
          ) : null}
        </div>
      </SectionPanel>

      {report ? (
        <SectionPanel title="Scorecard" eyebrow={fileName ?? "stats.json"}>
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-6">
              <div>
                <p className="text-faint text-[10px] font-semibold tracking-wider uppercase">Initial load</p>
                <p className={`font-mono text-4xl font-bold tabular-nums ${over ? "text-bad" : "text-good"}`}>
                  {kb(report.initialBytes)}
                </p>
              </div>
              <StatusPill tone={over ? "warn" : "good"}>
                {over ? `${kb(overBy)} over budget` : "within budget"}
              </StatusPill>
            </div>
            <p className="text-ink text-sm leading-6">
              {over
                ? `Your initial bundle is ${kb(report.initialBytes)} — ${kb(overBy)} over the ${kb(BUDGET_BYTES)} budget. Heavier bundles delay when the page becomes interactive, especially on mobile.`
                : `Your initial bundle is ${kb(report.initialBytes)}, under the ${kb(BUDGET_BYTES)} budget. Good — the page stays quick to load.`}
            </p>
            <div className="grid min-w-0 grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: "Total JS", value: kb(report.totalBytes) },
                { label: "Vendor", value: kb(report.vendorBytes) },
                { label: "App", value: kb(report.appBytes) },
                { label: "Assets", value: String(report.assetCount) },
              ].map((s) => (
                <div key={s.label} className="tile p-3">
                  <p className="text-faint text-[10px] font-semibold tracking-wider uppercase">{s.label}</p>
                  <p className="text-ink mt-1 font-mono text-lg font-semibold tabular-nums">{s.value}</p>
                </div>
              ))}
            </div>
          </div>
        </SectionPanel>
      ) : (
        <div className="border-line text-muted flex items-center gap-2 rounded-xl border border-dashed p-6 text-sm">
          <Package className="size-4" /> Upload a stats.json to see the budget scorecard.
        </div>
      )}
    </div>
  );
}
