"use client";

import { useCallback, useState } from "react";
import type { DevLensRun } from "@devlens/schema/run";

// zod is heavy; load the validator lazily so it never ships in the route entry —
// it's only needed once the user actually picks/uploads files. (Import-trace showed
// this static import was dragging all of zod onto the / dashboard.)
const loadSchema = () => import("@devlens/schema/run").then((m) => m.devLensRunSchema);

/** Minimal File System Access API surface (not in lib.dom yet); Chromium-only. */
interface PickedFile {
  kind: string;
  name: string;
  getFile(): Promise<File>;
}
interface DirHandle {
  values(): AsyncIterable<PickedFile>;
}
type Picker = () => Promise<DirHandle>;

/**
 * Reads a repo's `.devlens/history/` directory (written by `@devlens/cli run`) via
 * the File System Access API — closing the CLI→dashboard loop with no server.
 * Pick the `.devlens/history` folder; run_*.json files are parsed + validated.
 */
export function useRunIngest() {
  const [runs, setRuns] = useState<DevLensRun[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const supported = typeof window !== "undefined" && "showDirectoryPicker" in window;

  const ingest = useCallback(async () => {
    setError(null);
    const picker = (window as unknown as { showDirectoryPicker?: Picker }).showDirectoryPicker;
    if (!picker) {
      setError("Directory access needs a Chromium browser (Chrome/Edge/Arc).");
      return;
    }
    setBusy(true);
    try {
      const devLensRunSchema = await loadSchema();
      const dir = await picker();
      const found: DevLensRun[] = [];
      let skipped = 0;
      for await (const entry of dir.values()) {
        if (entry.kind !== "file" || !entry.name.startsWith("run_") || !entry.name.endsWith(".json"))
          continue;
        try {
          const text = await (await entry.getFile()).text();
          const parsed = devLensRunSchema.safeParse(JSON.parse(text));
          if (parsed.success) found.push(parsed.data);
          else skipped++;
        } catch {
          skipped++;
        }
      }
      found.sort((a, b) => a.ts.localeCompare(b.ts));
      setRuns(found);
      if (found.length === 0) {
        setError(
          skipped > 0 ? "No valid run files (wrong schema version?)." : "No run_*.json files in that folder.",
        );
      }
    } catch (e) {
      // AbortError = user cancelled the picker; not an error.
      if (!(e instanceof DOMException && e.name === "AbortError")) {
        setError(e instanceof Error ? e.message : "Could not read the folder.");
      }
    } finally {
      setBusy(false);
    }
  }, []);

  /** Fallback for non-Chromium / manual use: parse a hand-picked set of run_*.json files. */
  const ingestFiles = useCallback(async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setBusy(true);
    setError(null);
    const devLensRunSchema = await loadSchema();
    const found: DevLensRun[] = [];
    let skipped = 0;
    // Folder uploads (webkitdirectory) bring the whole tree — only touch run_*.json.
    for (const f of Array.from(files)) {
      if (!f.name.startsWith("run_") || !f.name.endsWith(".json")) continue;
      try {
        const parsed = devLensRunSchema.safeParse(JSON.parse(await f.text()));
        if (parsed.success) found.push(parsed.data);
        else skipped++;
      } catch {
        skipped++;
      }
    }
    found.sort((a, b) => a.ts.localeCompare(b.ts));
    setRuns(found);
    if (found.length === 0)
      setError(
        skipped > 0
          ? "No valid run files in that selection."
          : "No run_*.json found (pick the repo root or .devlens/history).",
      );
    setBusy(false);
  }, []);

  return { runs, error, busy, supported, ingest, ingestFiles };
}
