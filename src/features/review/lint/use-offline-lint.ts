"use client";

import * as Comlink from "comlink";
import { useCallback, useEffect, useRef, useState } from "react";
import type { LintApi } from "../worker/lint.worker";
import { type LintRequest, type LintResponse } from "./schema";

/**
 * Spawns the oxc lint worker once and talks to it over Comlink (`await api.lint(req)`).
 * The `new Worker(new URL(..., import.meta.url))` pattern is what Turbopack uses to
 * discover + bundle the worker and its .wasm asset. Type-only import of LintApi keeps
 * the worker code out of the main bundle.
 */
export function useOfflineLint() {
  const apiRef = useRef<Comlink.Remote<LintApi> | null>(null);
  const [result, setResult] = useState<LintResponse | null>(null);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    const worker = new Worker(new URL("../worker/lint.worker.ts", import.meta.url));
    apiRef.current = Comlink.wrap<LintApi>(worker);
    return () => {
      apiRef.current = null;
      worker.terminate();
    };
  }, []);

  const lint = useCallback(async (req: LintRequest) => {
    if (!apiRef.current) return;
    setRunning(true);
    try {
      setResult(await apiRef.current.lint(req));
    } finally {
      setRunning(false);
    }
  }, []);

  return { lint, result, running };
}
