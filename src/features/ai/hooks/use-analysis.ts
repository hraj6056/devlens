"use client";

import { useMutation } from "@tanstack/react-query";
import type { AuditReport } from "@/src/features/audit/types";
import type { AiAnalysis } from "../types";

async function runAnalysis(report: AuditReport): Promise<AiAnalysis> {
  const response = await fetch("/api/analyze", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ report }),
  });

  const data: unknown = await response.json();
  if (!response.ok) {
    const message =
      typeof data === "object" && data && "error" in data ? String(data.error) : "Analysis failed";
    throw new Error(message);
  }
  return data as AiAnalysis;
}

/** Drives the AI panel: call `mutate(report)`, read `data`/`isPending`/`error`. */
export function useAnalysis() {
  return useMutation({ mutationFn: runAnalysis });
}
