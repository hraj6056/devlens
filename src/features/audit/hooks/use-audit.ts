"use client";

import { useMutation } from "@tanstack/react-query";
import type { AuditReport, AuditStrategy } from "../types";

type RunAuditInput = {
  url: string;
  strategy?: AuditStrategy;
};

async function runAudit({ url, strategy = "mobile" }: RunAuditInput): Promise<AuditReport> {
  const response = await fetch("/api/audit", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url, strategy }),
  });

  const data: unknown = await response.json();
  if (!response.ok) {
    const message = typeof data === "object" && data && "error" in data ? String(data.error) : "Audit failed";
    throw new Error(message);
  }
  return data as AuditReport;
}

/** Drives the audit form: call `mutate({ url })`, read `data`/`isPending`/`error`. */
export function useAudit() {
  return useMutation({ mutationFn: runAudit });
}
