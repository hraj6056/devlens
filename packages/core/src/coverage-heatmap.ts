import { SourceMapConsumer } from "source-map-js";
import type { CoverageHeatmapFile } from "@devlens/schema/runtime";
import { loadSourceMap, sanitizeSourcePath, isFrameworkNoise } from "./source-map";

type Range = { start: number; end: number };
type CoverageEntry = { url: string; text: string; ranges: Range[] };
type RawMap = { sources?: string[]; sourcesContent?: (string | null)[] };

/** Scan up to this many chunks (app files often sit in chunks with modest total unused). */
const MAX_CHUNKS = 40;
/** Emit at most this many files, ranked by dead-line count. */
const MAX_FILES = 12;
/** Skip giant files — keeps the ledger small. */
const MAX_SOURCE_BYTES = 96 * 1024;

/** Byte offset of the start of each (1-indexed) line, for mapping genLine/genCol → offset. */
function lineStartOffsets(text: string): number[] {
  const starts = [0];
  for (let i = 0; i < text.length; i++) if (text.charCodeAt(i) === 10) starts.push(i + 1);
  return starts;
}

/** Is byte `off` inside any used range? Ranges (CDP *used* spans) sorted by start. */
function inUsed(off: number, ranges: Range[]): boolean {
  for (const r of ranges) {
    if (off < r.start) return false;
    if (off < r.end) return true;
  }
  return false;
}

const isApp = (raw: string, clean: string) => !isFrameworkNoise(raw) && !/node_modules\//.test(clean);

/**
 * DevTools-style coverage heatmap: map each chunk's *used* byte ranges back through its source
 * map to original lines, so the UI can render the real source with green (executed) / red (dead)
 * gutters. A line is `used` if any of its mappings fall in a used range, dead if mapped but never
 * used. Original source comes from the map's `sourcesContent`. App code only; best-effort.
 */
export async function buildCoverageHeatmap(entries: CoverageEntry[]): Promise<CoverageHeatmapFile[]> {
  const chunks = entries
    .filter((e) => e.url.endsWith(".js"))
    .map((e) => ({ e, unused: e.text.length - e.ranges.reduce((n, r) => n + (r.end - r.start), 0) }))
    .filter((x) => x.unused > 0)
    .sort((a, b) => b.unused - a.unused)
    .slice(0, MAX_CHUNKS);

  const files = new Map<string, { used: Set<number>; mapped: Set<number>; source: string }>();

  for (const { e } of chunks) {
    const rawMap = (await loadSourceMap(e.url)) as RawMap | null;
    if (!rawMap?.sources) continue;
    // Original source per `sources` entry (parallel arrays) — more reliable than sourceContentFor.
    const contentBySource = new Map<string, string>();
    rawMap.sources.forEach((s, i) => {
      const c = rawMap.sourcesContent?.[i];
      if (typeof c === "string") contentBySource.set(s, c);
    });
    if (contentBySource.size === 0) continue;

    let consumer: SourceMapConsumer;
    try {
      consumer = new SourceMapConsumer(rawMap as ConstructorParameters<typeof SourceMapConsumer>[0]);
    } catch {
      continue;
    }
    const sorted = [...e.ranges].sort((a, b) => a.start - b.start);
    const starts = lineStartOffsets(e.text);

    consumer.eachMapping((m) => {
      if (!m.source || m.originalLine == null) return;
      const clean = sanitizeSourcePath(m.source);
      if (!isApp(m.source, clean)) return;
      const content = contentBySource.get(m.source);
      if (!content) return;
      let entry = files.get(clean);
      if (!entry) {
        if (content.length > MAX_SOURCE_BYTES) return;
        entry = { used: new Set(), mapped: new Set(), source: content };
        files.set(clean, entry);
      }
      const off = (starts[m.generatedLine - 1] ?? 0) + m.generatedColumn;
      entry.mapped.add(m.originalLine);
      if (inUsed(off, sorted)) entry.used.add(m.originalLine);
    });
  }

  const out: CoverageHeatmapFile[] = [];
  for (const [file, { used, mapped, source }] of files) {
    const unusedLines = [...mapped].filter((l) => !used.has(l)).sort((a, b) => a - b);
    if (unusedLines.length === 0) continue;
    out.push({ file, source, usedLines: [...used].sort((a, b) => a - b), unusedLines });
  }
  return out.sort((a, b) => b.unusedLines.length - a.unusedLines.length).slice(0, MAX_FILES);
}
