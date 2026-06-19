"use client";

import { useCallback, useState } from "react";
import { analyzeSnapshot, isHeapSnapshot } from "./analyzer";
import type { MemoryReport, MemoryWorkerResponse } from "./types";

type State = {
  report: MemoryReport | null;
  error: string | null;
  isAnalyzing: boolean;
  fileName: string | null;
};

/** Parse + analyze a .heapsnapshot off the main thread (Web Worker), with an inline fallback. */
export function useMemoryAnalysis() {
  const [state, setState] = useState<State>({
    report: null,
    error: null,
    isAnalyzing: false,
    fileName: null,
  });

  const analyze = useCallback(async (file: File) => {
    setState({ report: null, error: null, isAnalyzing: true, fileName: file.name });
    const text = await file.text();

    const finishInline = () => {
      try {
        const json: unknown = JSON.parse(text);
        if (!isHeapSnapshot(json)) {
          setState((s) => ({ ...s, isAnalyzing: false, error: "That doesn't look like a .heapsnapshot." }));
          return;
        }
        setState((s) => ({ ...s, isAnalyzing: false, report: analyzeSnapshot(json) }));
      } catch {
        setState((s) => ({ ...s, isAnalyzing: false, error: "Could not parse the file as JSON." }));
      }
    };

    if (typeof Worker === "undefined") {
      finishInline();
      return;
    }

    try {
      const worker = new Worker(new URL("./analyzer.worker.ts", import.meta.url));
      worker.onmessage = (event: MessageEvent<MemoryWorkerResponse>) => {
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
        finishInline();
      };
      worker.postMessage({ text });
    } catch {
      finishInline();
    }
  }, []);

  return { ...state, analyze };
}
