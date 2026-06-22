"use client";

import { Check, Loader2, Zap } from "lucide-react";
import { SectionPanel } from "@/src/components/dashboard/section-panel";
import type { LintFinding, LintSeverity } from "@devlens/schema/lint";

const SEV_CLASS: Record<LintSeverity, string> = {
  error: "border-bad/30 bg-bad/10 text-bad",
  warning: "border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400",
  info: "border-line bg-fill text-muted",
};

/** Offline static-analysis findings for the active file (oxc, runs as you type). */
export function LintPanel({
  findings,
  processing,
  error,
}: {
  findings: LintFinding[];
  processing: boolean;
  error: string | null;
}) {
  return (
    <SectionPanel title="Offline lints" eyebrow="oxc · instant · runs before AI">
      <div className="mb-2 flex items-center">
        {processing ? (
          <span className="text-faint inline-flex items-center gap-1 font-mono text-[10px]">
            <Loader2 className="size-3 animate-spin" /> linting
          </span>
        ) : (
          <span className="text-faint inline-flex items-center gap-1 font-mono text-[10px]">
            <Zap className="size-3" /> {findings.length} issue{findings.length === 1 ? "" : "s"}
          </span>
        )}
      </div>
      {error ? (
        <p className="text-faint font-mono text-xs">Couldn’t parse this file: {error}</p>
      ) : findings.length === 0 ? (
        <p className="text-muted inline-flex items-center gap-2 text-sm">
          <Check className="text-good size-4" /> No structural issues — clean.
        </p>
      ) : (
        <ul className="space-y-2">
          {findings.map((f, i) => (
            <li
              key={`${f.ruleId}-${f.loc.line}-${f.loc.column}-${i}`}
              className="border-line rounded-md border p-2.5"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold uppercase ${SEV_CLASS[f.severity]}`}
                >
                  {f.severity}
                </span>
                <span className="text-faint font-mono text-[10px]">{f.ruleId}</span>
                <span className="text-faint font-mono text-[10px]">
                  {f.loc.line}:{f.loc.column}
                </span>
              </div>
              <p className="text-ink mt-1.5 text-sm">{f.message}</p>
              {f.suggestion ? <p className="text-muted mt-1 text-xs">{f.suggestion}</p> : null}
            </li>
          ))}
        </ul>
      )}
    </SectionPanel>
  );
}
