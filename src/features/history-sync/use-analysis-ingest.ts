"use client";

import { useCallback, useState } from "react";
import type { AnalysisReport } from "@devlens/schema/analysis";

// Lazy zod: validator only loads when the user ingests, keeping zod out of the entry.
const loadSchema = () => import("@devlens/schema/analysis").then((m) => m.analysisReportSchema);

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
 * Reads `analysis_latest.json` (written by `devlens analyze`) from a repo's
 * `.devlens/history` folder via the File System Access API. Studio-side, no server.
 */
export function useAnalysisIngest() {
  const [report, setReport] = useState<AnalysisReport | null>(null);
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
      const analysisReportSchema = await loadSchema();
      const dir = await picker();
      let found: AnalysisReport | null = null;
      let invalid = false;
      for await (const entry of dir.values()) {
        if (entry.kind !== "file" || entry.name !== "analysis_latest.json") continue;
        const text = await (await entry.getFile()).text();
        const parsed = analysisReportSchema.safeParse(JSON.parse(text));
        if (parsed.success) found = parsed.data;
        else invalid = true;
        break;
      }
      setReport(found);
      if (!found)
        setError(
          invalid
            ? "analysis_latest.json failed validation (schema mismatch)."
            : "No analysis_latest.json — run `devlens analyze` first.",
        );
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError")) {
        setError(e instanceof Error ? e.message : "Could not read the folder.");
      }
    } finally {
      setBusy(false);
    }
  }, []);

  /** Fallback / manual: parse a hand-picked analysis_latest.json (or any analyze output). */
  const ingestFiles = useCallback(async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setBusy(true);
    setError(null);
    const analysisReportSchema = await loadSchema();
    // Folder uploads bring the whole tree — pick out analysis_latest.json.
    const file = Array.from(files).find((f) => f.name === "analysis_latest.json") ?? files[0];
    try {
      const parsed = analysisReportSchema.safeParse(JSON.parse(await file.text()));
      if (parsed.success) setReport(parsed.data);
      else setError("That file isn't a valid analysis report (schema mismatch).");
    } catch {
      setError("Could not parse the file as JSON.");
    } finally {
      setBusy(false);
    }
  }, []);

  return { report, error, busy, supported, ingest, ingestFiles };
}
