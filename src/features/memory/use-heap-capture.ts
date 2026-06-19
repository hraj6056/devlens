"use client";

import { useCallback, useState } from "react";
import type { MemoryReport } from "./types";

type State = {
  report: MemoryReport | null;
  error: string | null;
  isCapturing: boolean;
  capturedUrl: string | null;
};

/** Live heap capture via the Node backend (/api/heap-capture drives headless Chromium). */
export function useHeapCapture() {
  const [state, setState] = useState<State>({
    report: null,
    error: null,
    isCapturing: false,
    capturedUrl: null,
  });

  const capture = useCallback(async (url: string) => {
    setState({ report: null, error: null, isCapturing: true, capturedUrl: null });
    try {
      const res = await fetch("/api/heap-capture", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const data = (await res.json()) as { report?: MemoryReport; error?: string; capturedUrl?: string };
      if (!res.ok || data.error || !data.report) {
        setState((s) => ({ ...s, isCapturing: false, error: data.error ?? "Capture failed." }));
        return;
      }
      setState({
        report: data.report,
        error: null,
        isCapturing: false,
        capturedUrl: data.capturedUrl ?? url,
      });
    } catch {
      setState((s) => ({ ...s, isCapturing: false, error: "Network error reaching the capture service." }));
    }
  }, []);

  return { ...state, capture };
}
