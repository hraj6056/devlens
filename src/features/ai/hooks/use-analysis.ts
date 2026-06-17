"use client";

import { useQuery } from "@tanstack/react-query";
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

/**
 * Cached AI analysis for a report. Keyed by url+fetchedAt, so navigating away
 * and back (or re-mounting the panel) reuses the result instead of re-calling Gemini.
 */
export function useAnalysis(report: AuditReport | null) {
  return useQuery({
    queryKey: ["analysis", report?.url, report?.fetchedAt],
    queryFn: () => runAnalysis(report as AuditReport),
    enabled: Boolean(report),
    staleTime: Infinity,
    gcTime: Infinity,
  });
}
