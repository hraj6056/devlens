"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SectionPanel } from "@/src/components/dashboard/section-panel";
import { useUsageStore } from "@/src/lib/usage-store";

const fmt = (n: number) => n.toLocaleString();

export function UsagePanel() {
  const tokens = useUsageStore((s) => s.tokens);
  const calls = useUsageStore((s) => s.calls);
  const budget = useUsageStore((s) => s.budget);
  const setBudget = useUsageStore((s) => s.setBudget);
  const reset = useUsageStore((s) => s.reset);
  const [draft, setDraft] = useState("");

  const pct = budget > 0 ? Math.min(100, Math.round((tokens / budget) * 100)) : 0;
  const remaining = budget > 0 ? Math.max(0, budget - tokens) : null;
  const barColor = pct >= 90 ? "bg-bad" : pct >= 70 ? "bg-warn" : "bg-primary";

  return (
    <SectionPanel title="AI Usage" eyebrow="Gemini tokens">
      <div className="space-y-4 text-sm" suppressHydrationWarning>
        <div className="grid grid-cols-2 gap-3">
          <div className="tile p-3">
            <p className="text-faint font-mono text-[10px] tracking-wider uppercase">Tokens used</p>
            <p className="text-ink mt-1 font-mono text-xl font-semibold tabular-nums">{fmt(tokens)}</p>
          </div>
          <div className="tile p-3">
            <p className="text-faint font-mono text-[10px] tracking-wider uppercase">AI calls</p>
            <p className="text-ink mt-1 font-mono text-xl font-semibold tabular-nums">{fmt(calls)}</p>
          </div>
        </div>

        {budget > 0 ? (
          <div>
            <div className="mb-1.5 flex items-center justify-between font-mono text-xs">
              <span className="text-muted">Budget</span>
              <span className="text-ink tabular-nums">
                {fmt(remaining ?? 0)} left of {fmt(budget)}
              </span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-white/5">
              <div className={`h-full rounded-full ${barColor}`} style={{ width: `${pct}%` }} />
            </div>
          </div>
        ) : null}

        <div className="flex flex-wrap items-center gap-2">
          <Input
            type="number"
            min={0}
            inputMode="numeric"
            placeholder="Token budget (optional)"
            className="h-9 max-w-56"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
          />
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setBudget(Number(draft) || 0);
              setDraft("");
            }}
          >
            Set budget
          </Button>
          <Button variant="outline" size="sm" onClick={reset}>
            Reset usage
          </Button>
        </div>

        <p className="text-faint text-xs leading-6">
          Counted from Gemini&apos;s reported token usage. Google doesn&apos;t expose remaining free-tier
          quota — set a budget above to track usage against it.
        </p>
      </div>
    </SectionPanel>
  );
}
