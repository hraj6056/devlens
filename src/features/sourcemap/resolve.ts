import { SourceMapConsumer } from "source-map-js";

export type ResolvedPosition = {
  source: string | null;
  line: number | null;
  column: number | null;
  name: string | null;
  /** Code excerpt around the original line, if the map embeds sourcesContent. */
  snippet?: string;
};

/** A few-line excerpt around `line` (1-based) from original source content. */
export function snippetAround(content: string, line: number): string {
  const lines = content.split("\n");
  const start = Math.max(0, line - 3);
  const end = Math.min(lines.length, line + 2);
  return lines
    .slice(start, end)
    .map((l, i) => `${start + i + 1 === line ? "→ " : "  "}${start + i + 1}  ${l}`)
    .join("\n");
}

/**
 * Map a minified position back to its original source via a source map.
 * Pure + isomorphic (source-map-js): used by the UI and the /api/sourcemap CLI
 * endpoint. Throws on an unparseable map; returns null source when unmapped.
 */
export function resolvePosition(map: object | string, line: number, column: number): ResolvedPosition {
  const json = typeof map === "string" ? JSON.parse(map) : map;
  const consumer = new SourceMapConsumer(json);
  const pos = consumer.originalPositionFor({ line, column: Number.isFinite(column) ? column : 0 });
  const content = pos.source ? consumer.sourceContentFor(pos.source, true) : null;
  return {
    source: pos.source ?? null,
    line: pos.line ?? null,
    column: pos.column ?? null,
    name: pos.name ?? null,
    snippet: content && pos.line ? snippetAround(content, pos.line) : undefined,
  };
}
