import { StatusPill } from "@/src/components/dashboard/status-pill";
import type { BlockingCall, SessionLeakReport } from "@devlens/schema/runtime";

const mb = (b: number) => `${(b / 1024 / 1024).toFixed(1)} MB`;
const prettyUrl = (u: string) => u.replace(/^https?:\/\/[^/]+/, "").replace(/\?.*$/, "") || "/";

/** Tiny inline-SVG area sparkline — the heap-per-iteration curve, no chart lib. */
function Sparkline({ values, climbing }: { values: number[]; climbing: boolean }) {
  const w = 240;
  const h = 44;
  const pad = 5;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const pts = values.map((v, i) => {
    const x = pad + (i / (values.length - 1)) * (w - 2 * pad);
    const y = h - pad - ((v - min) / range) * (h - 2 * pad);
    return [x, y] as const;
  });
  const line = pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" ");
  const area = `${line} L${pts[pts.length - 1][0].toFixed(1)} ${h - pad} L${pts[0][0].toFixed(1)} ${h - pad} Z`;
  const stroke = climbing ? "var(--color-rose-500, #f43f5e)" : "var(--color-emerald-500, #10b981)";
  return (
    <svg
      width={w}
      height={h}
      viewBox={`0 0 ${w} ${h}`}
      className="max-w-full"
      role="img"
      aria-label="Heap usage per iteration"
    >
      <path d={area} fill={stroke} opacity={0.12} />
      <path d={line} fill="none" stroke={stroke} strokeWidth={1.5} strokeLinejoin="round" />
      <circle cx={pts[pts.length - 1][0]} cy={pts[pts.length - 1][1]} r={2.5} fill={stroke} />
    </svg>
  );
}

const KIND_META: Record<BlockingCall["kind"], { label: string; bad: boolean }> = {
  "sync-xhr": { label: "Sync XHR", bad: true },
  "long-task": { label: "Long task", bad: true },
  "slow-request": { label: "Slow request", bad: false },
};

export function SessionLeakCard({ session }: { session: SessionLeakReport }) {
  const tl = session.memoryTimeline ?? [];
  const blocking = session.blockingCalls ?? [];
  const slope = tl.length >= 2 ? tl[tl.length - 1] - tl[0] : 0;
  const climbing = slope > 256 * 1024; // >256 KB across the loop
  const confirmed = blocking.filter((b) => b.kind !== "slow-request").length;
  const leaking = session.hotspots.length > 0 || climbing;

  // One glanceable verdict for the whole session.
  const verdict = confirmed > 0 || leaking ? "warn" : "good";
  const verdictLabel =
    confirmed > 0
      ? `${confirmed} blocking call${confirmed === 1 ? "" : "s"}`
      : leaking
        ? "Memory climbing"
        : "Clean";

  // Counts per blocking kind for the chip row.
  const counts = blocking.reduce<Record<string, number>>(
    (m, b) => ({ ...m, [b.kind]: (m[b.kind] ?? 0) + 1 }),
    {},
  );

  return (
    <div className="border-line space-y-4 rounded-xl border p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-ink text-sm font-semibold">Interactive session</span>
          <span className="text-faint font-mono text-[10px]">
            {prettyUrl(session.targetUrl)} · {session.iterations}× loop
          </span>
        </div>
        <StatusPill tone={verdict}>{verdictLabel}</StatusPill>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {/* Memory curve */}
        <div className="border-line-soft rounded-lg border p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-faint text-[10px] font-semibold tracking-wider uppercase">
              Heap over loop
            </span>
            <span className={`text-xs font-semibold ${climbing ? "text-bad" : "text-good"}`}>
              {climbing ? "↑ climbing" : "→ stable"}
            </span>
          </div>
          {tl.length >= 2 ? (
            <>
              <Sparkline values={tl} climbing={climbing} />
              <div className="text-muted mt-1 flex justify-between font-mono text-[11px] tabular-nums">
                <span>{mb(tl[0])}</span>
                <span className={climbing ? "text-bad font-semibold" : ""}>
                  {slope >= 0 ? "+" : ""}
                  {(slope / 1024).toFixed(0)} KB
                </span>
                <span>{mb(tl[tl.length - 1])}</span>
              </div>
            </>
          ) : (
            <p className="text-muted text-xs">No timeline captured.</p>
          )}
        </div>

        {/* Leak verdict */}
        <div className="border-line-soft rounded-lg border p-3">
          <span className="text-faint text-[10px] font-semibold tracking-wider uppercase">
            Retained allocations
          </span>
          {session.hotspots.length === 0 ? (
            <p className="text-good mt-2 text-sm font-medium">✓ Nothing survived GC — no compounding leak.</p>
          ) : (
            <ul className="mt-2 space-y-1.5">
              {session.hotspots.slice(0, 4).map((h) => (
                <li key={`${h.file}:${h.line}`} className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-ink min-w-0 truncate font-mono">
                    {h.file.replace(/^.*\/(?=src\/|node_modules\/)/, "")}:{h.line}
                  </span>
                  <span className="text-bad shrink-0 font-mono tabular-nums">
                    {(h.bytes / 1024).toFixed(0)} KB
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Blocking calls */}
      <div>
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <span className="text-faint text-[10px] font-semibold tracking-wider uppercase">
            Blocking calls
          </span>
          {blocking.length === 0 ? (
            <span className="text-good text-xs font-medium">✓ none</span>
          ) : (
            Object.entries(counts).map(([kind, n]) => {
              const meta = KIND_META[kind as keyof typeof KIND_META];
              return (
                <span
                  key={kind}
                  className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                    meta.bad
                      ? "bg-rose-500/15 text-rose-600 dark:text-rose-400"
                      : "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                  }`}
                >
                  {n} {meta.label}
                  {n === 1 ? "" : "s"}
                </span>
              );
            })
          )}
        </div>
        {blocking.length > 0 ? (
          <ul className="divide-line-soft divide-y">
            {blocking.slice(0, 6).map((b, i) => (
              <li key={i} className="flex items-center justify-between gap-3 py-1.5 text-xs">
                <span className="min-w-0 truncate">
                  <span className={`font-semibold ${b.kind === "slow-request" ? "text-warn" : "text-bad"}`}>
                    {KIND_META[b.kind].label}
                  </span>
                  <span className="text-muted font-mono">
                    {" "}
                    {b.url ? prettyUrl(b.url) : "main-thread task"}
                  </span>
                </span>
                <span className="text-faint shrink-0 font-mono tabular-nums">
                  {Math.round(b.durationMs)} ms
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted text-xs">No sync XHR, long tasks, or slow requests during the loop.</p>
        )}
      </div>
    </div>
  );
}
