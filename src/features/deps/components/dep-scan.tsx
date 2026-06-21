"use client";

import { useState } from "react";
import { ShieldCheck, Weight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { SectionPanel } from "@/src/components/dashboard/section-panel";
import { StatusPill } from "@/src/components/dashboard/status-pill";
import { useArchiveReport } from "@/src/features/history/archive";
import { ReportExport } from "@/src/lib/report-export";
import { depScanToMarkdown } from "../markdown";
import { useDepScan } from "../use-dep-scan";
import { usePackageSize } from "../use-package-size";
import type { DepSeverity } from "../types";

const kb = (b: number) => `${(b / 1024).toFixed(1)} KB`;

/** On-demand single-package size lookup via the cached bundlephobia proxy. */
function SizeLookup() {
  const [pkg, setPkg] = useState("");
  const size = usePackageSize();
  return (
    <div className="border-line-soft mt-2 border-t pt-4">
      <h3 className="text-faint text-xs font-semibold uppercase">Package size</h3>
      <p className="text-muted mt-1 mb-2 text-sm leading-6">
        Check any npm package’s minified + gzip size (via bundlephobia, cached).
      </p>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          value={pkg}
          onChange={(e) => setPkg(e.target.value)}
          placeholder="e.g. dayjs or react@18.2.0"
          className="h-10 font-mono text-xs"
        />
        <Button
          variant="outline"
          onClick={() => size.mutate(pkg)}
          disabled={size.isPending || pkg.trim().length < 1}
          className="h-10 shrink-0"
        >
          <Weight className="size-4" />
          {size.isPending ? "Checking…" : "Get size"}
        </Button>
      </div>
      {size.isError ? <p className="text-bad mt-2 text-sm">{size.error.message}</p> : null}
      {!size.isError && size.data ? (
        <p className="text-ink mt-2 font-mono text-sm">
          {size.data.name}
          {size.data.version ? `@${size.data.version}` : ""}: {kb(size.data.size)}{" "}
          <span className="text-faint">min</span> · <span className="text-good">{kb(size.data.gzip)}</span>{" "}
          <span className="text-faint">gzip</span>
        </p>
      ) : null}
    </div>
  );
}

const SAMPLE = `{
  "dependencies": {
    "lodash": "4.17.11",
    "axios": "0.21.0",
    "minimist": "1.2.0",
    "react": "18.2.0"
  }
}`;

function tone(s: DepSeverity): "warn" | "neutral" | "good" {
  if (s === "CRITICAL" || s === "HIGH") return "warn";
  if (s === "UNKNOWN") return "good";
  return "neutral";
}

export function DepScan() {
  const [text, setText] = useState("");
  const scan = useDepScan();
  const report = scan.data;

  useArchiveReport(
    report
      ? {
          id: `deps:${report.total}-${report.vulnerable.length}`,
          kind: "deps",
          title: `Dependency scan · ${report.total} deps`,
          subtitle: `${report.vulnerable.length} vulnerable · worst ${report.worst}`,
          markdown: depScanToMarkdown(report),
        }
      : null,
  );

  return (
    <SectionPanel title="Dependency Security" eyebrow="package.json → OSV.dev vulnerabilities">
      <div className="space-y-3">
        <p className="text-muted text-sm leading-6">
          Paste your <code className="font-mono text-xs">package.json</code> to check dependencies against{" "}
          <strong className="text-ink">OSV.dev</strong> (open-source vulnerability database). Runs in your
          browser — nothing is uploaded to our servers.
        </p>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-faint text-xs">Dependencies + devDependencies are scanned.</span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="text-muted rounded-full"
            onClick={() => setText(SAMPLE)}
          >
            Load sample
          </Button>
        </div>
        <Textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={6}
          spellCheck={false}
          placeholder='{ "dependencies": { "lodash": "4.17.11" } }'
          className="font-mono text-xs"
        />
        <Button onClick={() => scan.mutate(text)} disabled={scan.isPending || text.trim().length < 10}>
          <ShieldCheck className="size-4" />
          {scan.isPending ? "Scanning…" : "Scan dependencies"}
        </Button>

        {scan.isError ? (
          <div className="border-bad/30 bg-bad/10 text-bad rounded-lg border p-3 text-sm font-medium">
            {scan.error instanceof Error ? scan.error.message : "Scan failed"}
          </div>
        ) : null}

        {report ? (
          <div className="space-y-4 pt-1">
            <ReportExport markdown={depScanToMarkdown(report)} filename="devlens-dep-scan.md" />

            <div className="flex flex-wrap items-center gap-2">
              <StatusPill tone={report.vulnerable.length ? tone(report.worst) : "good"}>
                {report.vulnerable.length ? `Worst: ${report.worst}` : "No known vulnerabilities"}
              </StatusPill>
              <span className="text-faint font-mono text-xs">
                {report.vulnerable.length} vulnerable · {report.cleanCount} clean · {report.total} total
              </span>
            </div>

            {report.vulnerable.length > 0 ? (
              <ul className="space-y-2">
                {report.vulnerable.map((f) => (
                  <li key={f.name} className="border-line rounded-md border p-3">
                    <p className="text-ink font-mono text-sm font-semibold">
                      {f.name}
                      <span className="text-faint">@{f.version}</span>
                    </p>
                    <ul className="mt-2 space-y-2">
                      {f.vulns.map((v) => (
                        <li key={v.id} className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <StatusPill tone={tone(v.severity)}>{v.severity}</StatusPill>
                            <a
                              href={v.url}
                              target="_blank"
                              rel="noreferrer"
                              className="text-accent font-mono text-xs hover:underline"
                            >
                              {v.id}
                            </a>
                            {v.fixedIn ? (
                              <span className="text-good font-mono text-[11px]">→ fix in {v.fixedIn}</span>
                            ) : null}
                          </div>
                          <p className="text-muted mt-1 text-sm leading-6">{v.summary}</p>
                        </li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-good text-sm">All scanned dependencies are free of known OSV advisories.</p>
            )}

            {report.alternatives.length > 0 ? (
              <div>
                <h3 className="text-faint text-xs font-semibold uppercase">Lighter alternatives</h3>
                <ul className="mt-2 space-y-2">
                  {report.alternatives.map((a) => (
                    <li key={a.name} className="border-line rounded-md border p-3">
                      <p className="text-ink text-sm font-medium">
                        <span className="font-mono">{a.name}</span> → {a.to}
                      </p>
                      <p className="text-muted mt-1 text-sm leading-6">{a.note}</p>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        ) : null}

        <SizeLookup />
      </div>
    </SectionPanel>
  );
}
