"use client";

import { useState } from "react";
import { SectionPanel } from "@/src/components/dashboard/section-panel";
import { StatusPill } from "@/src/components/dashboard/status-pill";
import { analyzeStats, formatBytes } from "../analyzer";
import { statsSchema } from "../schema";
import type { BundleReport } from "../types";

function SizeBars({ items, max }: { items: { name: string; bytes: number }[]; max: number }) {
  return (
    <div className="space-y-3">
      {items.map((item) => (
        <div key={item.name} className="min-w-0">
          <div className="mb-1 flex items-center justify-between gap-3 text-sm">
            <span className="min-w-0 truncate font-mono text-xs text-slate-700">{item.name}</span>
            <span className="shrink-0 text-slate-500">{formatBytes(item.bytes)}</span>
          </div>
          <div className="h-2 rounded-full bg-slate-100">
            <div
              className="h-2 rounded-full bg-teal-700"
              style={{ width: `${max > 0 ? Math.max(2, (item.bytes / max) * 100) : 0}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-slate-200 p-3">
      <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">{label}</p>
      <p className="mt-1 text-lg font-semibold text-slate-950">{value}</p>
    </div>
  );
}

export function BundleAnalyzer() {
  const [report, setReport] = useState<BundleReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);

  async function handleFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setError(null);
    setReport(null);
    setFileName(file.name);

    try {
      const json: unknown = JSON.parse(await file.text());
      const parsed = statsSchema.safeParse(json);
      if (!parsed.success || (!parsed.data.assets && !parsed.data.modules && !parsed.data.chunks)) {
        setError("That doesn't look like a webpack stats.json (no assets/chunks/modules).");
        return;
      }
      setReport(analyzeStats(parsed.data));
    } catch {
      setError("Could not parse the file as JSON.");
    }
  }

  const maxAsset = report?.largestAssets[0]?.bytes ?? 0;
  const maxModule = report?.largestModules[0]?.bytes ?? 0;

  return (
    <div className="mx-auto w-full max-w-4xl min-w-0 space-y-4 sm:space-y-6">
      <SectionPanel title="Bundle Analyzer" eyebrow="Upload stats.json → analysis">
        <div className="space-y-3 text-sm leading-6 text-slate-600">
          <p>
            Generate stats with <code className="font-mono text-xs">next build</code> +{" "}
            <code className="font-mono text-xs">webpack --json</code> (or any webpack{" "}
            <code className="font-mono text-xs">stats.json</code>), then upload it. Analysis runs locally in
            your browser — nothing is uploaded to a server.
          </p>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-md bg-teal-700 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-teal-800">
            <input type="file" accept=".json,application/json" onChange={handleFile} className="sr-only" />
            Choose stats.json
          </label>
          {fileName ? <p className="text-xs text-slate-500">Loaded: {fileName}</p> : null}
        </div>
      </SectionPanel>

      {error ? (
        <div className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-700">
          {error}
        </div>
      ) : null}

      {report ? (
        <div className="space-y-4 sm:space-y-6">
          <SectionPanel title="Overview" eyebrow="Totals">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <Stat label="Total assets" value={formatBytes(report.totalBytes)} />
              <Stat label="Initial chunks" value={formatBytes(report.initialBytes)} />
              <Stat label="Async chunks" value={String(report.asyncChunkCount)} />
              <Stat label="Vendor code" value={formatBytes(report.vendorBytes)} />
              <Stat label="App code" value={formatBytes(report.appBytes)} />
              <Stat label="Modules" value={String(report.moduleCount)} />
            </div>
          </SectionPanel>

          <SectionPanel title="Optimization Suggestions" eyebrow="Actionable">
            <ul className="list-disc space-y-1 pl-5 text-sm leading-6 text-slate-600">
              {report.suggestions.map((suggestion) => (
                <li key={suggestion}>{suggestion}</li>
              ))}
            </ul>
          </SectionPanel>

          {report.duplicatePackages.length > 0 ? (
            <SectionPanel title="Duplicate Packages" eyebrow="Multiple copies">
              <ul className="space-y-2">
                {report.duplicatePackages.map((dup) => (
                  <li key={dup.name} className="rounded-md border border-slate-200 p-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-semibold text-slate-950">{dup.name}</span>
                      <StatusPill tone="warn">{dup.copies} copies</StatusPill>
                    </div>
                    <ul className="mt-2 space-y-0.5">
                      {dup.locations.map((loc) => (
                        <li key={loc} className="truncate font-mono text-xs text-slate-500">
                          {loc}
                        </li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ul>
            </SectionPanel>
          ) : null}

          <div className="grid gap-4 sm:gap-6 xl:grid-cols-2">
            <SectionPanel title="Largest Assets" eyebrow="Emitted files">
              <SizeBars items={report.largestAssets} max={maxAsset} />
            </SectionPanel>
            <SectionPanel title="Largest Modules" eyebrow="Source weight">
              <SizeBars items={report.largestModules} max={maxModule} />
            </SectionPanel>
          </div>
        </div>
      ) : null}
    </div>
  );
}
