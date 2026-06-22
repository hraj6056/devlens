"use client";

import * as Comlink from "comlink";
import { useEffect, useRef, useState } from "react";
import type { LintApi } from "../worker/lint.worker";
import { type LintFinding } from "@devlens/schema/lint";

/**
 * Debounced offline lints for the editor. Spawns the oxc worker once and talks to
 * it over Comlink (`await api.lint`). Re-runs `delay` ms after `code` stops changing
 * so typing never blocks. `new Worker(new URL(..., import.meta.url))` is the pattern
 * Turbopack uses to discover + bundle the worker and its .wasm asset.
 */
export function useOfflineLint(code: string, filename: string, delay = 350) {
  const apiRef = useRef<Comlink.Remote<LintApi> | null>(null);
  const [findings, setFindings] = useState<LintFinding[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const worker = new Worker(new URL("../worker/lint.worker.ts", import.meta.url));
    apiRef.current = Comlink.wrap<LintApi>(worker);
    return () => {
      apiRef.current = null;
      worker.terminate();
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    // Empty-check lives inside the debounced callback (not the effect body) so we never
    // call setState synchronously during an effect.
    const handle = setTimeout(async () => {
      if (!code.trim()) {
        if (!cancelled) {
          setFindings([]);
          setError(null);
        }
        return;
      }
      const api = apiRef.current;
      if (!api) return;
      setIsProcessing(true);
      try {
        const res = await api.lint({ code, filename });
        if (cancelled) return;
        setError(res.error);
        setFindings(res.error ? [] : res.findings);
      } catch {
        if (!cancelled) setError("Lint worker failed.");
      } finally {
        if (!cancelled) setIsProcessing(false);
      }
    }, delay);
    return () => {
      cancelled = true;
      clearTimeout(handle);
    };
  }, [code, filename, delay]);

  return { findings, isProcessing, error };
}
