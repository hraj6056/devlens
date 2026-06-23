"use client";

import { useMutation } from "@tanstack/react-query";
import { useKeysStore } from "@/src/features/settings/store";
import { runPageSpeed } from "../api/pagespeed-browser";
import type { AuditReport, AuditStrategy } from "../types";
import { normalizeAuditUrl } from "../url";

type RunAuditInput = {
  url: string;
  strategy?: AuditStrategy;
};

/**
 * Drives the audit form. Calls Google PageSpeed directly with the user's key
 * (BYOK); throws a clear error if the key is missing.
 */
export function useAudit() {
  const pagespeedKey = useKeysStore((state) => state.pagespeedKey);

  return useMutation<AuditReport, Error, RunAuditInput>({
    mutationFn: async ({ url, strategy = "mobile" }) => {
      const parsed = normalizeAuditUrl(url);
      if (!parsed.ok) {
        throw new Error(parsed.error);
      }
      const key = pagespeedKey.trim();
      if (!key) {
        throw new Error("Add your Google PageSpeed key in Settings to run audits.");
      }
      return runPageSpeed(parsed.url, strategy, key);
    },
  });
}
