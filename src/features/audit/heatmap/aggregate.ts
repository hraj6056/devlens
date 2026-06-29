import type { AnalysisReport } from "@devlens/schema/analysis";
import type { DevLensRun } from "@devlens/schema/run";

/** One signal that contributes heat to a file, with its source line. */
export type HeatContributor = {
  kind: "unused-js" | "memory" | "session-leak" | "insight";
  label: string;
  bytes: number; // 0 for insights (counted via weight)
  line?: number;
};

export type FileHeat = {
  file: string;
  heat: number; // weighted byte-equivalent score (for ranking + bar intensity)
  unusedBytes: number;
  memoryBytes: number;
  leakBytes: number;
  insightCount: number;
  contributors: HeatContributor[];
};

/** A thread-offload / code-split insight is weighted as this many bytes of heat. */
const INSIGHT_WEIGHT = 64 * 1024;

function bucket(map: Map<string, FileHeat>, file: string): FileHeat {
  let f = map.get(file);
  if (!f) {
    f = { file, heat: 0, unusedBytes: 0, memoryBytes: 0, leakBytes: 0, insightCount: 0, contributors: [] };
    map.set(file, f);
  }
  return f;
}

/**
 * Fold every source-mapped signal in the latest analysis + run into a per-file heat score.
 * Pure + deterministic — the heat map is computed in the browser from data already loaded;
 * no new ledger field. `heat` is a weighted byte-equivalent so files rank across signal types.
 */
export function computeFileHeat(analysis: AnalysisReport | null, run: DevLensRun | null): FileHeat[] {
  const map = new Map<string, FileHeat>();

  // Unused JS — attribute each source-mapped chunk's unused bytes to its mapped file.
  for (const c of run?.runtime?.coverage ?? []) {
    if (!c.source || c.unusedBytes <= 0) continue;
    const f = bucket(map, c.source.file);
    f.unusedBytes += c.unusedBytes;
    f.contributors.push({ kind: "unused-js", label: "unused JS", bytes: c.unusedBytes, line: c.source.line });
  }

  // Load-time retained heap.
  for (const h of run?.runtime?.memoryHotspots ?? []) {
    const f = bucket(map, h.file);
    f.memoryBytes += h.bytes;
    f.contributors.push({ kind: "memory", label: `heap · ${h.functionName}`, bytes: h.bytes, line: h.line });
  }

  // Interactive-session leak survivors.
  for (const h of run?.runtime?.sessionLeaks?.hotspots ?? []) {
    const f = bucket(map, h.file);
    f.leakBytes += h.bytes;
    f.contributors.push({
      kind: "session-leak",
      label: `leak · ${h.functionName}`,
      bytes: h.bytes,
      line: h.line,
    });
  }

  // Static architectural insights (thread-offload / code-split).
  for (const i of analysis?.insights ?? []) {
    const f = bucket(map, i.file);
    f.insightCount += 1;
    f.contributors.push({
      kind: "insight",
      label: `${i.kind}${i.symbol ? ` · ${i.symbol}` : ""}`,
      bytes: 0,
      line: i.line,
    });
  }

  for (const f of map.values()) {
    f.heat = f.unusedBytes + f.memoryBytes + f.leakBytes + f.insightCount * INSIGHT_WEIGHT;
    f.contributors.sort((a, b) => b.bytes - a.bytes);
  }
  return [...map.values()].sort((a, b) => b.heat - a.heat);
}
