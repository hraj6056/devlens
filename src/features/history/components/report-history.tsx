"use client";

import { useMemo, useState } from "react";
import { SectionPanel } from "@/src/components/dashboard/section-panel";
import { useAuditStore } from "@/src/features/audit/store";
import { useHistoryStore } from "../store";

function scoreTone(value: number): string {
  if (value >= 90) return "text-good";
  if (value >= 50) return "text-warn";
  return "text-bad";
}

function formatWhen(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function ReportHistory() {
  const entries = useHistoryStore((state) => state.entries);
  const remove = useHistoryStore((state) => state.remove);
  const clear = useHistoryStore((state) => state.clear);
  const setReport = useAuditStore((state) => state.setReport);
  const requestAudit = useAuditStore((state) => state.requestAudit);

  const [query, setQuery] = useState("");
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return entries;
    return entries.filter((entry) => entry.url.toLowerCase().includes(q));
  }, [entries, query]);

  return (
    <div id="reports" className="scroll-mt-24">
      <SectionPanel title="Report History" eyebrow="Saved audits">
        {entries.length === 0 ? (
          <p className="text-muted text-sm leading-6">
            No saved reports yet. Run an audit and it will appear here.
          </p>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search by URL"
                aria-label="Search reports"
                className="border-line ring-accent h-9 w-full min-w-0 rounded-md border px-3 text-sm outline-none focus:ring-2"
              />
              <button
                onClick={clear}
                className="border-line text-muted h-9 shrink-0 rounded-md border px-3 text-xs font-medium hover:bg-white/[0.03]"
              >
                Clear all
              </button>
            </div>

            {filtered.length === 0 ? (
              <p className="text-faint text-sm">No reports match “{query}”.</p>
            ) : (
              <ul className="space-y-2">
                {filtered.map((entry) => (
                  <li key={entry.id} className="border-line min-w-0 rounded-md border p-3">
                    <div className="flex min-w-0 items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-ink truncate text-sm font-semibold">{entry.url}</p>
                        <p className="text-faint text-xs">
                          {entry.strategy} · {formatWhen(entry.fetchedAt)}
                          {entry.source === "stub" ? " · stub" : ""}
                        </p>
                      </div>
                      <p className={`shrink-0 text-sm font-semibold ${scoreTone(entry.performance)}`}>
                        {entry.performance}
                      </p>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <button
                        onClick={() => setReport(entry.report)}
                        className="border-line text-ink rounded-md border px-2.5 py-1 text-xs font-medium hover:bg-white/[0.03]"
                      >
                        View
                      </button>
                      <button
                        onClick={() => requestAudit(entry.url, entry.strategy)}
                        className="border-line text-ink rounded-md border px-2.5 py-1 text-xs font-medium hover:bg-white/[0.03]"
                      >
                        Re-run
                      </button>
                      <button
                        onClick={() => remove(entry.id)}
                        className="border-bad/30 text-bad hover:bg-bad/10 rounded-md border px-2.5 py-1 text-xs font-medium"
                      >
                        Delete
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </SectionPanel>
    </div>
  );
}
