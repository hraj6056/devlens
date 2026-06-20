"use client";

import { SectionPanel } from "@/src/components/dashboard/section-panel";
import { StatusPill } from "@/src/components/dashboard/status-pill";
import { useArchiveReport } from "@/src/features/history/archive";
import { ReportExport } from "@/src/lib/report-export";
import { formatBytes } from "../analyzer";
import { bundleReportToMarkdown } from "../markdown";
import { useBundleAnalysis } from "../use-bundle-analysis";

function SizeBars({ items, max }: { items: { name: string; bytes: number }[]; max: number }) {
  return (
    <div className="space-y-3">
      {items.map((item) => (
        <div key={item.name} className="min-w-0">
          <div className="mb-1 flex items-center justify-between gap-3 text-sm">
            <span className="text-ink min-w-0 truncate font-mono text-xs">{item.name}</span>
            <span className="text-faint shrink-0">{formatBytes(item.bytes)}</span>
          </div>
          <div className="bg-fill h-1.5 overflow-hidden rounded-full">
            <div
              className="from-accent-dim to-accent h-full rounded-full bg-gradient-to-r"
              style={{
                width: `${max > 0 ? Math.max(2, (item.bytes / max) * 100) : 0}%`,
                boxShadow: "0 0 12px -2px var(--color-accent-glow)",
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="border-line rounded-md border p-3">
      <p className="text-faint text-xs font-semibold tracking-wide uppercase">{label}</p>
      <p className="text-ink mt-1 text-lg font-semibold">{value}</p>
    </div>
  );
}

export function BundleAnalyzer() {
  const { report, error, isAnalyzing, fileName, analyze } = useBundleAnalysis();

  useArchiveReport(
    report
      ? {
          id: `bundle:${fileName ?? "stats.json"}`,
          kind: "bundle",
          title: fileName ?? "stats.json",
          subtitle: `${formatBytes(report.totalBytes)} · ${report.moduleCount} modules`,
          markdown: bundleReportToMarkdown(report, fileName ?? undefined),
        }
      : null,
  );

  function handleFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) analyze(file);
  }

  const maxAsset = report?.largestAssets[0]?.bytes ?? 0;
  const maxModule = report?.largestModules[0]?.bytes ?? 0;

  return (
    <div className="mx-auto w-full max-w-4xl min-w-0 space-y-4 sm:space-y-6">
      <SectionPanel title="Bundle Analyzer" eyebrow="Upload stats.json → analysis">
        <div className="text-muted space-y-3 text-sm leading-6">
          <p>
            Generate stats with <code className="font-mono text-xs">next build</code> +{" "}
            <code className="font-mono text-xs">webpack --json</code> (or any webpack{" "}
            <code className="font-mono text-xs">stats.json</code>), then upload it. Analysis runs locally in
            your browser — nothing is uploaded to a server.
          </p>
          <label className="bg-primary text-primary-foreground hover:bg-primary/80 inline-flex h-10 cursor-pointer items-center justify-center rounded-lg px-4 text-sm font-semibold transition-colors">
            <input type="file" accept=".json,application/json" onChange={handleFile} className="sr-only" />
            Choose stats.json
          </label>
          {fileName ? (
            <p className="text-faint text-xs">
              {isAnalyzing ? "Analyzing (in a background worker)…" : "Loaded:"} {fileName}
            </p>
          ) : null}
        </div>
      </SectionPanel>

      {error ? (
        <div className="border-bad/30 bg-bad/10 text-bad rounded-lg border p-4 text-sm font-medium">
          {error}
        </div>
      ) : null}

      {report ? (
        <div className="space-y-4 sm:space-y-6">
          <div className="flex items-center justify-between gap-3">
            <span className="text-faint font-mono text-[10px] tracking-[0.16em] uppercase">
              Export report
            </span>
            <ReportExport
              markdown={bundleReportToMarkdown(report, fileName ?? undefined)}
              filename="devlens-bundle.md"
            />
          </div>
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
            <ul className="text-muted list-disc space-y-1 pl-5 text-sm leading-6">
              {report.suggestions.map((suggestion) => (
                <li key={suggestion}>{suggestion}</li>
              ))}
            </ul>
          </SectionPanel>

          {report.duplicatePackages.length > 0 ? (
            <SectionPanel title="Duplicate Packages" eyebrow="Multiple copies">
              <ul className="space-y-2">
                {report.duplicatePackages.map((dup) => (
                  <li key={dup.name} className="border-line rounded-md border p-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-ink font-mono text-sm font-semibold">{dup.name}</span>
                      <StatusPill tone="warn">{dup.copies} copies</StatusPill>
                    </div>
                    <ul className="mt-2 space-y-0.5">
                      {dup.locations.map((loc) => (
                        <li key={loc} className="text-faint truncate font-mono text-xs">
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
