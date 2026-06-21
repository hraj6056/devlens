import { SectionPanel } from "@/src/components/dashboard/section-panel";
import { StatusPill } from "@/src/components/dashboard/status-pill";
import type { PerfDiagnostics } from "../types";

function ms(value: number): string {
  if (value <= 0) return "0 ms";
  return value >= 1000 ? `${(value / 1000).toFixed(value >= 10000 ? 1 : 2)} s` : `${value} ms`;
}
function kb(bytes: number): string {
  if (bytes <= 0) return "0 KB";
  return bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.round(bytes / 1024)} KB`;
}

// Rough thresholds → tone, so the worst numbers read at a glance.
const msTone = (v: number, warn: number, bad: number) => (v >= bad ? "warn" : v >= warn ? "neutral" : "good");
const byteTone = (v: number) => (v >= 100 * 1024 ? "warn" : v > 0 ? "neutral" : "good");

export function RenderBlockingPanel({ diagnostics }: { diagnostics: PerfDiagnostics }) {
  const { renderBlocking, bootupTimeMs, mainThreadWorkMs, unusedJsBytes, legacyJsBytes, thirdPartyMs } =
    diagnostics;

  const stats: { label: string; value: string; tone: "good" | "warn" | "neutral" }[] = [
    { label: "JS execution", value: ms(bootupTimeMs), tone: msTone(bootupTimeMs, 1000, 2000) },
    { label: "Main-thread work", value: ms(mainThreadWorkMs), tone: msTone(mainThreadWorkMs, 2000, 4000) },
    { label: "Third-party block", value: ms(thirdPartyMs), tone: msTone(thirdPartyMs, 100, 250) },
    { label: "Unused JS", value: kb(unusedJsBytes), tone: byteTone(unusedJsBytes) },
    { label: "Legacy JS", value: kb(legacyJsBytes), tone: byteTone(legacyJsBytes) },
  ];

  const empty = renderBlocking.length === 0 && stats.every((s) => s.tone === "good");

  return (
    <SectionPanel title="Render-Blocking & JS Cost" eyebrow="Main-thread diagnostics">
      {empty ? (
        <p className="text-muted text-sm">No render-blocking resources or heavy JS — this page is lean.</p>
      ) : (
        <div className="space-y-4">
          <div className="grid min-w-0 grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {stats.map((stat) => (
              <div key={stat.label} className="tile min-w-0 p-3">
                <p className="text-faint font-mono text-[10px] tracking-wider uppercase">{stat.label}</p>
                <p
                  className={`mt-1.5 font-mono text-lg font-semibold tabular-nums ${
                    stat.tone === "warn" ? "text-warn" : stat.tone === "good" ? "text-good" : "text-ink"
                  }`}
                >
                  {stat.value}
                </p>
              </div>
            ))}
          </div>

          {renderBlocking.length > 0 ? (
            <div>
              <div className="flex items-center justify-between">
                <h3 className="text-faint text-xs font-semibold uppercase">Render-blocking resources</h3>
                <span className="text-faint font-mono text-xs">{renderBlocking.length}</span>
              </div>
              <ul className="divide-line-soft mt-2 divide-y">
                {renderBlocking.map((r, i) => (
                  <li key={`${r.url}-${i}`} className="flex min-w-0 items-center justify-between gap-3 py-2">
                    <span className="text-muted min-w-0 truncate font-mono text-xs" title={r.url}>
                      {r.url}
                    </span>
                    <StatusPill tone={r.wastedMs >= 500 ? "warn" : "neutral"}>+{r.wastedMs} ms</StatusPill>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      )}
    </SectionPanel>
  );
}
