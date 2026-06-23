import { findAlternatives } from "./alternatives";
import type { Dep, DepFinding, DepScanReport, DepSeverity, Vuln } from "./types";

const QUERY_BATCH = "https://api.osv.dev/v1/querybatch";
const VULN = "https://api.osv.dev/v1/vulns";
const SEVERITY_RANK: DepSeverity[] = ["UNKNOWN", "LOW", "MODERATE", "HIGH", "CRITICAL"];

/** Parse a package.json's dependencies + devDependencies into concrete-ish {name, version}. */
export function parsePackageJson(text: string): Dep[] {
  const json = JSON.parse(text) as {
    dependencies?: Record<string, string>;
    devDependencies?: Record<string, string>;
  };
  const merged = { ...(json.dependencies ?? {}), ...(json.devDependencies ?? {}) };
  return (
    Object.entries(merged)
      // Skip non-registry specs (workspace/git/file/link/url/npm-alias) before cleaning.
      .filter(([, range]) => !/^(npm:|workspace:|git|file:|link:|https?:)/i.test(range))
      .map(([name, range]) => ({ name, version: cleanVersion(range) }))
      .filter((d) => d.version.length > 0)
  );
}

/** Strip a semver range to a concrete version OSV can match ("^4.17.11" → "4.17.11"). */
function cleanVersion(range: string): string {
  const m = range.match(/(\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?)/);
  return m ? m[1] : "";
}

/** Map an OSV vuln record to our slim Vuln (severity from GHSA database_specific, else CVSS). */
// devlens-disable thread-offload — bounded: OSV affected/ranges/events are ≤ a handful per advisory.
function toVuln(raw: OsvVuln): Vuln {
  const ghsa = raw.database_specific?.severity?.toUpperCase();
  let severity: DepSeverity = "UNKNOWN";
  if (ghsa && SEVERITY_RANK.includes(ghsa as DepSeverity)) severity = ghsa as DepSeverity;
  else if (raw.severity?.length) severity = cvssToSeverity(raw.severity[0].score);

  let fixedIn: string | undefined;
  for (const a of raw.affected ?? []) {
    for (const r of a.ranges ?? []) {
      for (const e of r.events ?? []) if (e.fixed) fixedIn = e.fixed;
    }
  }
  return {
    id: raw.id,
    severity,
    summary: raw.summary ?? raw.details?.slice(0, 140) ?? raw.id,
    fixedIn,
    url: `https://osv.dev/vulnerability/${raw.id}`,
  };
}

/** CVSS vector/score → coarse band. Accepts a numeric base score or a vector string. */
function cvssToSeverity(score: string): DepSeverity {
  const n = Number.parseFloat(score);
  if (Number.isFinite(n)) {
    if (n >= 9) return "CRITICAL";
    if (n >= 7) return "HIGH";
    if (n >= 4) return "MODERATE";
    if (n > 0) return "LOW";
  }
  return "UNKNOWN";
}

type OsvVuln = {
  id: string;
  summary?: string;
  details?: string;
  severity?: { type: string; score: string }[];
  database_specific?: { severity?: string };
  affected?: { ranges?: { events?: { fixed?: string }[] }[] }[];
};

// devlens-disable thread-offload — bounded: one pass over each finding's small vuln list.
function worstOf(findings: DepFinding[]): DepSeverity {
  let worst: DepSeverity = "UNKNOWN";
  for (const f of findings)
    for (const v of f.vulns)
      if (SEVERITY_RANK.indexOf(v.severity) > SEVERITY_RANK.indexOf(worst)) worst = v.severity;
  return worst;
}

/**
 * Scan deps against OSV.dev (browser-direct, keyless, CORS-allowed). One batch
 * query for vuln IDs, then fetch unique vuln details (capped) for severity/fix.
 */
export async function scanDeps(deps: Dep[]): Promise<DepScanReport> {
  const alternatives = findAlternatives(deps);
  if (deps.length === 0) return { total: 0, cleanCount: 0, vulnerable: [], worst: "UNKNOWN", alternatives };

  const res = await fetch(QUERY_BATCH, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      queries: deps.map((d) => ({ package: { name: d.name, ecosystem: "npm" }, version: d.version })),
    }),
  });
  if (!res.ok) throw new Error(`OSV scan failed (${res.status}).`);
  const data = (await res.json()) as { results: { vulns?: { id: string }[] }[] };

  // Collect unique vuln IDs across all deps, then fetch details once each (capped).
  const idsByDep = data.results.map((r) => (r.vulns ?? []).map((v) => v.id));
  const uniqueIds = [...new Set(idsByDep.flat())].slice(0, 100);
  const details = new Map<string, Vuln>();
  await Promise.all(
    uniqueIds.map(async (id) => {
      try {
        const r = await fetch(`${VULN}/${id}`);
        if (r.ok) details.set(id, toVuln((await r.json()) as OsvVuln));
      } catch {
        /* skip unreachable vuln */
      }
    }),
  );

  const vulnerable: DepFinding[] = [];
  let cleanCount = 0;
  deps.forEach((dep, i) => {
    const ids = idsByDep[i];
    if (!ids.length) {
      cleanCount++;
      return;
    }
    const vulns = ids.map((id) => details.get(id)).filter((v): v is Vuln => !!v);
    if (vulns.length) {
      vulns.sort((a, b) => SEVERITY_RANK.indexOf(b.severity) - SEVERITY_RANK.indexOf(a.severity));
      vulnerable.push({ name: dep.name, version: dep.version, vulns });
    } else cleanCount++;
  });
  vulnerable.sort((a, b) => SEVERITY_RANK.indexOf(worstOf([b])) - SEVERITY_RANK.indexOf(worstOf([a])));

  return { total: deps.length, cleanCount, vulnerable, worst: worstOf(vulnerable), alternatives };
}
