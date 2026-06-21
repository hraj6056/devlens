"use client";

import { useEffect, useState } from "react";
import { Palette } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SectionPanel } from "@/src/components/dashboard/section-panel";
import { useAuditStore } from "@/src/features/audit/store";
import { useArchiveReport } from "@/src/features/history/archive";
import { ReportExport } from "@/src/lib/report-export";
import { useCachedResult, useToolCache } from "@/src/lib/tool-cache";
import { cssToMarkdown } from "../markdown";
import { useCssAnalyze, type CssReport } from "../use-preflight";

const kb = (b: number) => `${Math.round(b / 1024)} KB`;

export function CssAnalysis() {
  const target = useAuditStore((s) => s.url);
  const [url, setUrl] = useState("");
  const css = useCssAnalyze();
  const cached = useCachedResult<CssReport>("css", target);
  const r = css.data ?? cached;
  const effective = url.trim() || target;

  useEffect(() => {
    if (css.data) useToolCache.getState().save(`css:${css.data.url}`, css.data);
  }, [css.data]);

  useArchiveReport(
    r
      ? {
          id: `css:${r.url}`,
          kind: "css",
          title: r.url,
          subtitle: `${r.rules} rules · ${r.importants} !important`,
          markdown: cssToMarkdown(r),
        }
      : null,
  );

  const stats = r
    ? [
        { label: "Rules", value: r.rules.toLocaleString() },
        { label: "Selectors", value: r.selectors.toLocaleString() },
        { label: "Declarations", value: r.declarations.toLocaleString() },
        { label: "!important", value: r.importants.toLocaleString() },
        { label: "Unique colors", value: r.uniqueColors.toLocaleString() },
        { label: "Media queries", value: r.mediaQueries.toLocaleString() },
        { label: "Max specificity", value: r.maxSpecificity },
        { label: "CSS size", value: kb(r.cssBytes) },
      ]
    : [];

  return (
    <SectionPanel title="CSS Complexity" eyebrow="@projectwallace · server-fetched">
      <div className="space-y-4">
        <p className="text-muted text-sm leading-6">
          Fetches the page’s inline + linked stylesheets server-side and reports complexity: rule/selector
          counts, specificity, <code className="font-mono text-xs">!important</code> usage, colors, and media
          queries.
        </p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder={target || "https://example.com"}
            className="h-10"
            inputMode="url"
          />
          <Button
            onClick={() => css.mutate(effective)}
            disabled={css.isPending || effective.trim().length < 3}
            className="h-10 shrink-0"
          >
            <Palette className="size-4" />
            {css.isPending ? "Analyzing…" : "Analyze CSS"}
          </Button>
        </div>

        {css.isError ? (
          <div className="border-bad/30 bg-bad/10 text-bad rounded-lg border p-3 text-sm font-medium">
            {css.error.message}
          </div>
        ) : null}

        {r ? (
          <>
            <ReportExport markdown={cssToMarkdown(r)} filename="devlens-css.md" />
            <p className="text-faint font-mono text-xs">
              {r.sheets} linked stylesheet(s) + inline · {kb(r.cssBytes)} analyzed
            </p>
            <div className="grid min-w-0 grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {stats.map((s) => (
                <div key={s.label} className="tile p-3">
                  <p className="text-faint text-[10px] font-semibold tracking-wider uppercase">{s.label}</p>
                  <p className="text-ink mt-1 font-mono text-lg font-semibold tabular-nums">{s.value}</p>
                </div>
              ))}
            </div>
          </>
        ) : null}
      </div>
    </SectionPanel>
  );
}
