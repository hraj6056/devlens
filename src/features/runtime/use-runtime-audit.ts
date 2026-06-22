"use client";

import { useMutation } from "@tanstack/react-query";
import type { RuntimeAuditPayload } from "@devlens/schema/runtime";

/** Run the headless-Chrome runtime audit (a11y + coverage + heap) for a URL. */
export function useRuntimeAudit() {
  return useMutation<RuntimeAuditPayload, Error, string>({
    mutationFn: async (url) => {
      const res = await fetch("/api/audit-runner", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const data = (await res.json()) as RuntimeAuditPayload & { error?: string };
      if (!res.ok || data.error) throw new Error(data.error ?? `Runtime audit failed (${res.status}).`);
      return data;
    },
  });
}
