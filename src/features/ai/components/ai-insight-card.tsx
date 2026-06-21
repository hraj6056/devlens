"use client";

import { useState } from "react";
import { ChevronDown, Wrench } from "lucide-react";
import { StatusPill } from "@/src/components/dashboard/status-pill";
import type { AiInsight, Severity } from "../types";

function severityTone(severity: Severity) {
  return severity === "High" ? "warn" : severity === "Low" ? "good" : "neutral";
}

// Left accent rail keyed to severity — High pops, Low recedes.
function railClass(severity: Severity) {
  return severity === "High" ? "bg-warn" : severity === "Low" ? "bg-good" : "bg-line";
}

export function AiInsightCard({ insight }: { insight: AiInsight }) {
  const [open, setOpen] = useState(false);

  return (
    <article className="border-line bg-card relative overflow-hidden rounded-lg border">
      <span className={`absolute inset-y-0 left-0 w-0.5 ${railClass(insight.severity)}`} aria-hidden />

      <div className="space-y-3 p-4 pl-5">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <span className="text-faint font-mono text-[10px] font-medium tracking-[0.14em] uppercase">
            {insight.category}
          </span>
          <span className="text-line">·</span>
          <h4 className="text-ink min-w-0 font-semibold wrap-break-word">{insight.title}</h4>
          <StatusPill tone={severityTone(insight.severity)}>{insight.severity}</StatusPill>
        </div>

        {/* The fix — the headline action of the card. */}
        <div className="flex min-w-0 items-start gap-2">
          <Wrench className="text-accent mt-0.5 size-3.5 shrink-0" aria-hidden />
          <p className="text-ink min-w-0 text-sm leading-6 font-medium wrap-break-word">{insight.fix}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <StatusPill tone={severityTone(insight.impact)}>Impact: {insight.impact}</StatusPill>
          <StatusPill tone={severityTone(insight.effort)}>Effort: {insight.effort}</StatusPill>
          <span className="border-accent/30 bg-accent/10 text-accent rounded-full border px-2 py-0.5 font-mono text-[11px] font-medium">
            {insight.metricGain}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="text-muted hover:text-ink inline-flex items-center gap-1 text-xs font-medium transition-colors"
        >
          <ChevronDown
            className={`size-3.5 transition-transform duration-150 ${open ? "rotate-180" : ""}`}
            aria-hidden
          />
          {open ? "Hide details" : "Details"}
        </button>

        {/* Drawer — animates height via grid-rows (no bounce, 250ms). */}
        <div
          className={`grid transition-[grid-template-rows] duration-[250ms] ease-out ${
            open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
          }`}
        >
          <div className="min-h-0 overflow-hidden">
            <div className="border-line-soft text-muted space-y-3 border-t pt-3 text-sm leading-6">
              <div>
                <p className="text-faint text-[10px] font-semibold tracking-wider uppercase">
                  What&apos;s wrong
                </p>
                <p className="mt-1 wrap-break-word">{insight.detail}</p>
              </div>
              <div>
                <p className="text-faint text-[10px] font-semibold tracking-wider uppercase">Root cause</p>
                <p className="mt-1 wrap-break-word">{insight.rootCause}</p>
              </div>
              {insight.code ? (
                <div className="min-w-0">
                  <p className="text-faint text-[10px] font-semibold tracking-wider uppercase">
                    Fix · {insight.code.language}
                  </p>
                  <pre className="mt-1 min-w-0 overflow-x-auto rounded-md bg-(--code-bg) p-3 font-mono text-xs leading-6 text-(--code-fg)">
                    <code>{insight.code.snippet}</code>
                  </pre>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
