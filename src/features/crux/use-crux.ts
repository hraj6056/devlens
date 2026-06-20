"use client";

import { useQuery } from "@tanstack/react-query";
import { useKeysStore } from "@/src/features/settings/store";
import { fetchCrux } from "./api";
import type { CruxReport } from "./types";

/**
 * Real-user field data for a target (url + strategy). Reuses the Google
 * PageSpeed key (BYOK) since CrUX is a Google API key. Auto-runs when a key and
 * URL are present; cached per target. Resolves to null when Chrome has no data.
 */
export function useCrux(url: string | null, strategy: "mobile" | "desktop") {
  const key = useKeysStore((s) => s.pagespeedKey.trim());
  return useQuery<CruxReport | null>({
    queryKey: ["crux", url, strategy],
    enabled: key.length > 0 && !!url,
    staleTime: 30 * 60 * 1000,
    retry: false,
    queryFn: () => fetchCrux(url as string, strategy, key),
  });
}
