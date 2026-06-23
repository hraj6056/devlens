"use client";

import { useCallback, useState } from "react";
import type { BundleReport, BundleWorkerResponse } from "@devlens/bundle";

type State = {
  report: BundleReport | null;
  error: string | null;
  isAnalyzing: boolean;
  fileName: string | null;
};

/** Parse + analyze a stats.json off the main thread (Web Worker), with an inline fallback. */
export function useBundleAnalysis() {
  const [state, setState] = useState<State>({
    report: null,
    error: null,
    isAnalyzing: false,
    fileName: null,
  });

  const analyze = useCallback(async (file: File) => {
    setState({ report: null, error: null, isAnalyzing: true, fileName: file.name });
    const text = await file.text();

    const finishInline = async () => {
      try {
        // Lazy zod: load the parser only on the inline fallback path → keeps zod
        // (statsSchema) off the /bundle entry; the worker has its own copy.
        const { statsSchema, analyzeStats } = await import("@devlens/bundle");
        const parsed = statsSchema.safeParse(JSON.parse(text));
        if (!parsed.success || (!parsed.data.assets && !parsed.data.modules && !parsed.data.chunks)) {
          setState((s) => ({
            ...s,
            isAnalyzing: false,
            error: "That doesn't look like a webpack stats.json.",
          }));
          return;
        }
        setState((s) => ({ ...s, isAnalyzing: false, report: analyzeStats(parsed.data) }));
      } catch {
        setState((s) => ({ ...s, isAnalyzing: false, error: "Could not parse the file as JSON." }));
      }
    };

    if (typeof Worker === "undefined") {
      void finishInline();
      return;
    }

    try {
      const worker = new Worker(new URL("./analyzer.worker.ts", import.meta.url));
      worker.onmessage = (event: MessageEvent<BundleWorkerResponse>) => {
        const data = event.data;
        setState((s) =>
          "error" in data
            ? { ...s, isAnalyzing: false, error: data.error }
            : { ...s, isAnalyzing: false, report: data.report },
        );
        worker.terminate();
      };
      worker.onerror = () => {
        worker.terminate();
        void finishInline();
      };
      worker.postMessage({ text });
    } catch {
      void finishInline();
    }
  }, []);

  return { ...state, analyze };
}
