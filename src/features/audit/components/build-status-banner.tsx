"use client";

import type { AnalysisReport } from "@devlens/schema/analysis";
import type { CheckResult } from "@devlens/schema/config";
import type { DevLensRun } from "@devlens/schema/run";

const RULE_LABEL: Record<CheckResult["violations"][number]["rule"], string> = {
  "entry-bundle-leak": "Entry bundle leak",
  "thread-blocking-compute": "Thread-blocking compute",
  "memory-ceiling": "Memory ceiling",
  "bundle-regression": "Bundle regression",
};

/**
 * Studio "Build status" banner — renders the devlens check verdict (check_latest.json).
 * Green when invariants hold; crimson with the explicit violation list when breached.
 * Metric chips are derived from the same ledgers the gate evaluated (analysis + runs).
 */
export function BuildStatusBanner({
  check,
  analysis,
  runs,
}: {
  check: CheckResult;
  analysis: AnalysisReport | null;
  runs: DevLensRun[];
}) {
  const { passed, violations, config } = check;

  const entryLeaks = (analysis?.clientBoundaries ?? []).filter((b) => !b.lazy).length;
  const computeInsights = (analysis?.insights ?? []).filter((i) => i.kind === "thread-offload").length;
  const latestRun = runs.at(-1);
  const memBytes = (latestRun?.runtime?.memoryHotspots ?? []).reduce((acc, h) => acc + h.bytes, 0);
  const memMb = (memBytes / 1024 / 1024).toFixed(2);

  const tone = passed
    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
    : "border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-400";

  const computeChip = config.allowThreadBlockingCompute
    ? `Compute gate armed (${computeInsights} exemption${computeInsights === 1 ? "" : "s"})`
    : "Compute gate enforced";

  return (
    <div className={`rounded-lg border px-3 py-2.5 ${tone}`}>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-semibold">
        <span aria-hidden>{passed ? "🟢" : "🔴"}</span>
        <span>Build status: {passed ? "PASSING" : "FAILING"}</span>
        <span className="text-current/50" aria-hidden>
          ▸
        </span>
        <span className="text-xs font-medium text-current/80">
          {entryLeaks} entry leak{entryLeaks === 1 ? "" : "s"} · {memMb} MB retained · {computeChip}
        </span>
      </div>

      {!passed && violations.length > 0 ? (
        <ul className="mt-2 space-y-1">
          {violations.map((v, i) => (
            <li key={i} className="font-mono text-[11px] leading-5 text-current/90">
              <span className="font-semibold">[{RULE_LABEL[v.rule]}]</span> {v.message}
              {v.detail ? <span className="text-current/60"> — {v.detail}</span> : null}
            </li>
          ))}
        </ul>
      ) : null}

      <p className="mt-1 font-mono text-[10px] text-current/50">
        devlens check · {new Date(check.ts).toLocaleString()}
      </p>
    </div>
  );
}
