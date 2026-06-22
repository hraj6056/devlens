"use client";

import { useQuery } from "@tanstack/react-query";
import { useKeysStore } from "@/src/features/settings/store";
import { fetchRepoHistory, listPullRequests, listRepos } from "../api";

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

/** A repo's .devlens/history (runs + latest analysis) via the GitHub contents API. */
export function useRepoHistory(fullName: string | null) {
  const token = useKeysStore((s) => s.githubToken.trim());
  return useQuery({
    queryKey: ["github", "devlens-history", fullName],
    enabled: token.length > 0 && !!fullName,
    staleTime: 60 * 1000,
    retry: false,
    queryFn: () => fetchRepoHistory(token, fullName as string),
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
