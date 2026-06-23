import type { AnalysisReport } from "@devlens/schema/analysis";
import type { CheckResult } from "@devlens/schema/config";
import type { DevLensRun } from "@devlens/schema/run";
import type { GitHubPR, GitHubRepo } from "./types";

const BASE = "https://api.github.com";

/**
 * Call the GitHub REST API directly from the browser with the user's PAT (BYOK).
 * The token never leaves the browser except to api.github.com. Maps the common
 * failure codes to clear, actionable messages.
 */
async function githubFetch<T>(path: string, token: string): Promise<T> {
  const trimmed = token.trim();
  if (!trimmed) throw new Error("Add a GitHub token in Settings to connect.");

  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, {
      headers: {
        Authorization: `Bearer ${trimmed}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
      },
    });
  } catch {
    throw new Error("Network error reaching GitHub. Check your connection.");
  }

  if (res.status === 401) throw new Error("GitHub rejected the token (401). Check it in Settings.");
  if (res.status === 403) {
    const remaining = res.headers.get("x-ratelimit-remaining");
    throw new Error(
      remaining === "0" ? "GitHub rate limit reached. Try again later." : "GitHub access forbidden (403).",
    );
  }
  if (res.status === 404) throw new Error("Not found (404) — token may lack access to this resource.");
  if (!res.ok) throw new Error(`GitHub request failed (${res.status}).`);

  return (await res.json()) as T;
}

type RawRepo = {
  id: number;
  full_name: string;
  name: string;
  owner: { login: string };
  private: boolean;
  default_branch: string;
  updated_at: string;
  language: string | null;
  stargazers_count: number;
};

type RawPR = {
  id: number;
  number: number;
  title: string;
  user: { login: string } | null;
  head: { ref: string };
  base: { ref: string };
  draft: boolean;
  html_url: string;
  created_at: string;
};

export async function listRepos(token: string): Promise<GitHubRepo[]> {
  const raw = await githubFetch<RawRepo[]>(
    "/user/repos?sort=updated&per_page=50&affiliation=owner,collaborator,organization_member",
    token,
  );
  return raw.map((r) => ({
    id: r.id,
    fullName: r.full_name,
    name: r.name,
    owner: r.owner.login,
    private: r.private,
    defaultBranch: r.default_branch,
    updatedAt: r.updated_at,
    language: r.language,
    stars: r.stargazers_count,
  }));
}

type RawContentEntry = { name: string; path: string; type: string };
type RawContentFile = { content: string; encoding: string };

/** Decode GitHub's base64 (with newlines) file content as UTF-8. */
function decodeBase64(b64: string): string {
  const bin = atob(b64.replace(/\s/g, ""));
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

/**
 * Read a repo's `.devlens/history/` (written by `devlens run` / `analyze` in CI)
 * via the GitHub contents API — the GitOps loop without a server. Returns parsed,
 * schema-validated runs + the latest analysis. Empty if the folder doesn't exist.
 */
export async function fetchRepoHistory(
  token: string,
  fullName: string,
): Promise<{ runs: DevLensRun[]; analysis: AnalysisReport | null; check: CheckResult | null }> {
  let entries: RawContentEntry[];
  try {
    entries = await githubFetch<RawContentEntry[]>(`/repos/${fullName}/contents/.devlens/history`, token);
  } catch (e) {
    // No .devlens/history in the repo yet → empty, not an error.
    if (e instanceof Error && e.message.includes("(404)")) return { runs: [], analysis: null, check: null };
    throw e;
  }

  // Lazy zod (heavy): only load the validators when a repo is actually fetched,
  // keeping zod out of any route entry that merely imports this module's hooks.
  const [{ analysisReportSchema }, { devLensRunSchema }, { checkResultSchema }] = await Promise.all([
    import("@devlens/schema/analysis"),
    import("@devlens/schema/run"),
    import("@devlens/schema/config"),
  ]);

  const files = entries.filter((e) => e.type === "file" && e.name.endsWith(".json"));
  const runs: DevLensRun[] = [];
  let analysis: AnalysisReport | null = null;
  let check: CheckResult | null = null;
  for (const f of files) {
    const file = await githubFetch<RawContentFile>(`/repos/${fullName}/contents/${f.path}`, token);
    try {
      const json = JSON.parse(decodeBase64(file.content));
      if (f.name === "analysis_latest.json") {
        const p = analysisReportSchema.safeParse(json);
        if (p.success) analysis = p.data;
      } else if (f.name === "check_latest.json") {
        const p = checkResultSchema.safeParse(json);
        if (p.success) check = p.data;
      } else if (f.name.startsWith("run_")) {
        const p = devLensRunSchema.safeParse(json);
        if (p.success) runs.push(p.data);
      }
    } catch {
      // skip unparseable file
    }
  }
  runs.sort((a, b) => a.ts.localeCompare(b.ts));
  return { runs, analysis, check };
}

export async function listPullRequests(token: string, fullName: string): Promise<GitHubPR[]> {
  const raw = await githubFetch<RawPR[]>(`/repos/${fullName}/pulls?state=open&per_page=30`, token);
  return raw.map((p) => ({
    id: p.id,
    number: p.number,
    title: p.title,
    author: p.user?.login ?? "unknown",
    headRef: p.head.ref,
    baseRef: p.base.ref,
    draft: p.draft,
    url: p.html_url,
    createdAt: p.created_at,
  }));
}
