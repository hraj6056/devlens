"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
  const setUrl = useAuditStore((state) => state.setUrl);
  const setStrategy = useAuditStore((state) => state.setStrategy);
  const requestRun = useAuditStore((state) => state.requestRun);
  const router = useRouter();

  // View/Re-run live on /reports; the report renders on the dashboard, so go there.
  // Setting url+strategy makes the dashboard derive (and show) that target's report.
  const view = (url: string, strategy: (typeof entries)[number]["strategy"]) => {
    setUrl(url);
    setStrategy(strategy);
    router.push("/");
  };
  const rerun = (url: string, strategy: (typeof entries)[number]["strategy"]) => {
    requestRun(url, strategy);
    router.push("/");
  };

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
              <Input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search by URL"
                aria-label="Search reports"
              />
              <Button variant="outline" size="sm" className="shrink-0" onClick={clear}>
                Clear all
              </Button>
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
                      <Button variant="outline" size="sm" onClick={() => view(entry.url, entry.strategy)}>
                        View
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => rerun(entry.url, entry.strategy)}>
                        Re-run
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="border-bad/30 text-bad hover:bg-bad/10"
                        onClick={() => remove(entry.id)}
                      >
                        Delete
                      </Button>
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
