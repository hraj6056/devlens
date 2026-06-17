"use client";

import { useMutation } from "@tanstack/react-query";
import { useKeysStore } from "@/src/features/settings/store";
import { runPageSpeed } from "../api/pagespeed-browser";
import { buildStubReport } from "../data";
import { auditUrlSchema } from "../schema";
import type { AuditReport, AuditStrategy } from "../types";

type RunAuditInput = {
  url: string;
  strategy?: AuditStrategy;
};

/**
 * Drives the audit form. Calls Google PageSpeed directly with the user's key
 * (BYOK) when present; otherwise returns representative stub data.
 */
export function useAudit() {
  const pagespeedKey = useKeysStore((state) => state.pagespeedKey);

  return useMutation<AuditReport, Error, RunAuditInput>({
    mutationFn: async ({ url, strategy = "mobile" }) => {
      const parsed = auditUrlSchema.safeParse(url);
      if (!parsed.success) {
        throw new Error(parsed.error.issues[0]?.message ?? "Enter a valid URL");
      }
      const key = pagespeedKey.trim();
      if (!key) {
        return buildStubReport(parsed.data, strategy, new Date().toISOString());
      }
      return runPageSpeed(parsed.data, strategy, key);
    },
  });
}
