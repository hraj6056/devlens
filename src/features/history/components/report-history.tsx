"use client";

import { useMemo, useState } from "react";
import { SectionPanel } from "@/src/components/dashboard/section-panel";
import { useAuditStore } from "@/src/features/audit/store";
import { useHistoryStore } from "../store";

function scoreTone(value: number): string {
  if (value >= 90) return "text-emerald-700";
  if (value >= 50) return "text-amber-700";
  return "text-rose-700";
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
          <p className="text-sm leading-6 text-slate-600">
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
                className="h-9 w-full min-w-0 rounded-md border border-slate-300 px-3 text-sm ring-teal-600 outline-none focus:ring-2"
              />
              <button
                onClick={clear}
                className="h-9 shrink-0 rounded-md border border-slate-300 px-3 text-xs font-medium text-slate-600 hover:bg-slate-50"
              >
                Clear all
              </button>
            </div>

            {filtered.length === 0 ? (
              <p className="text-sm text-slate-500">No reports match “{query}”.</p>
            ) : (
              <ul className="space-y-2">
                {filtered.map((entry) => (
                  <li key={entry.id} className="min-w-0 rounded-md border border-slate-200 p-3">
                    <div className="flex min-w-0 items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-950">{entry.url}</p>
                        <p className="text-xs text-slate-500">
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
                        className="rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        View
                      </button>
                      <button
                        onClick={() => requestAudit(entry.url, entry.strategy)}
                        className="rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        Re-run
                      </button>
                      <button
                        onClick={() => remove(entry.id)}
                        className="rounded-md border border-rose-200 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-50"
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
