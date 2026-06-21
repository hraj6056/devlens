"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SectionPanel } from "@/src/components/dashboard/section-panel";
import { resolvePosition, type ResolvedPosition } from "../resolve";

type Resolved = ResolvedPosition;

/** Map a minified position (file:line:col) back to original source via an uploaded .map. */
export function SourceMapLinker() {
  const [mapText, setMapText] = useState<string | null>(null);
  const [mapName, setMapName] = useState<string | null>(null);
  const [line, setLine] = useState("");
  const [column, setColumn] = useState("");
  const [result, setResult] = useState<Resolved | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setMapName(file.name);
    setMapText(await file.text());
    setResult(null);
    setError(null);
  }

  function resolve() {
    setError(null);
    setResult(null);
    if (!mapText) {
      setError("Upload a .map file first.");
      return;
    }
    const ln = Number.parseInt(line, 10);
    const col = Number.parseInt(column, 10);
    if (!Number.isFinite(ln)) {
      setError("Enter a valid line number.");
      return;
    }
    try {
      const pos = resolvePosition(mapText, ln, col);
      if (!pos.source) {
        setError("No original position found for that line/column.");
        return;
      }
      setResult(pos);
    } catch {
      setError("Could not parse that file as a source map (.map JSON).");
    }
  }

  return (
    <SectionPanel title="Source Map Linker" eyebrow="Minified → original position">
      <div className="space-y-3">
        <p className="text-muted text-sm leading-6">
          Upload a <code className="font-mono text-xs">.map</code> and enter a minified line:column to resolve
          the original file, position, and (if embedded) a code snippet. Runs entirely in your browser. For
          CI/CLI, POST to <code className="font-mono text-xs">/api/sourcemap</code> with{" "}
          <code className="font-mono text-xs">{`{ map, line, column }`}</code>.
        </p>

        <div className="flex flex-wrap items-center gap-3">
          <label className="border-line text-muted hover:text-ink inline-flex h-10 cursor-pointer items-center rounded-lg border px-4 text-sm font-medium transition-colors">
            <input type="file" accept=".map,application/json" onChange={onFile} className="sr-only" />
            Upload .map
          </label>
          {mapName ? <span className="text-faint font-mono text-xs">{mapName}</span> : null}
        </div>

        <div className="flex flex-wrap gap-2">
          <Input
            value={line}
            onChange={(e) => setLine(e.target.value)}
            inputMode="numeric"
            placeholder="line"
            className="h-10 w-24 font-mono text-xs"
            aria-label="Line"
          />
          <Input
            value={column}
            onChange={(e) => setColumn(e.target.value)}
            inputMode="numeric"
            placeholder="column"
            className="h-10 w-24 font-mono text-xs"
            aria-label="Column"
          />
          <Button onClick={resolve} disabled={!mapText} className="h-10">
            Resolve
          </Button>
        </div>

        {error ? <p className="text-bad text-sm">{error}</p> : null}

        {result ? (
          <div className="border-line min-w-0 space-y-2 rounded-md border p-3">
            <p className="text-ink font-mono text-sm wrap-break-word">
              {result.source}:{result.line}:{result.column}
              {result.name ? <span className="text-accent"> · {result.name}</span> : null}
            </p>
            {result.snippet ? (
              <pre className="min-w-0 overflow-x-auto rounded-md bg-(--code-bg) p-3 font-mono text-xs leading-6 text-(--code-fg)">
                <code>{result.snippet}</code>
              </pre>
            ) : (
              <p className="text-faint text-xs">No embedded source content in this map for a snippet.</p>
            )}
          </div>
        ) : null}
      </div>
    </SectionPanel>
  );
}
