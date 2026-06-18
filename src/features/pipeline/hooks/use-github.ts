"use client";

import { useQuery } from "@tanstack/react-query";
import { useKeysStore } from "@/src/features/settings/store";
import { listPullRequests, listRepos } from "../api";

/** User's repositories (most-recently-updated first). Runs when a token exists. */
export function useRepos() {
  const token = useKeysStore((s) => s.githubToken.trim());
  return useQuery({
    queryKey: ["github", "repos"],
    enabled: token.length > 0,
    staleTime: 5 * 60 * 1000,
    retry: false,
    queryFn: () => listRepos(token),
  });
}

/** Open PRs for a selected repo. Runs when both a token and a repo are set. */
export function usePullRequests(fullName: string | null) {
  const token = useKeysStore((s) => s.githubToken.trim());
  return useQuery({
    queryKey: ["github", "prs", fullName],
    enabled: token.length > 0 && !!fullName,
    staleTime: 60 * 1000,
    retry: false,
    queryFn: () => listPullRequests(token, fullName as string),
  });
}
