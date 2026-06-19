import type { PageSpeedResponse, LighthouseAudit } from "./schema";
import type {
  AuditReport,
  AuditScore,
  CoreVital,
  Opportunity,
  PerfDiagnostics,
  RenderBlockingResource,
  ScoreKey,
  TimelinePoint,
} from "./types";

type NormalizeContext = {
  url: string;
  strategy: "mobile" | "desktop";
  fetchedAt: string;
};

const SCORE_LABELS: {
  key: ScoreKey;
  categoryKey: keyof PageSpeedResponse["lighthouseResult"]["categories"];
  label: string;
}[] = [
  { key: "performance", categoryKey: "performance", label: "Performance" },
  { key: "accessibility", categoryKey: "accessibility", label: "Accessibility" },
  { key: "bestPractices", categoryKey: "best-practices", label: "Best Practices" },
  { key: "seo", categoryKey: "seo", label: "SEO" },
];

const VITAL_AUDIT_IDS: { id: string; label: string }[] = [
  { id: "largest-contentful-paint", label: "LCP" },
  { id: "cumulative-layout-shift", label: "CLS" },
  { id: "interaction-to-next-paint", label: "INP" },
  { id: "server-response-time", label: "TTFB" },
  { id: "first-contentful-paint", label: "FCP" },
];

function toScorePercent(score: number | null | undefined): number {
  if (typeof score !== "number") return 0;
  return Math.round(score * 100);
}

/** Lighthouse audit score (0-1) → Core Web Vital status. */
function toVitalStatus(score: number | null | undefined): CoreVital["status"] {
  if (typeof score !== "number") return "Needs work";
  if (score >= 0.9) return "Good";
  if (score >= 0.5) return "Needs work";
  return "Poor";
}

function buildScores(categories: PageSpeedResponse["lighthouseResult"]["categories"]): AuditScore[] {
  return SCORE_LABELS.map(({ key, categoryKey, label }) => ({
    key,
    label,
    value: toScorePercent(categories[categoryKey]?.score),
    delta: "From latest run",
  }));
}

function buildVitals(audits: Record<string, LighthouseAudit>): CoreVital[] {
  return VITAL_AUDIT_IDS.flatMap(({ id, label }) => {
    const audit = audits[id];
    if (!audit) return [];
    return [{ label, value: audit.displayValue ?? "—", status: toVitalStatus(audit.score) }];
  });
}

/** Performance "budget pressure" per vital: higher = worse (further from a perfect score). */
function buildTimeline(audits: Record<string, LighthouseAudit>): TimelinePoint[] {
  return VITAL_AUDIT_IDS.flatMap(({ id, label }) => {
    const audit = audits[id];
    if (!audit || typeof audit.score !== "number") return [];
    return [{ label, value: Math.round((1 - audit.score) * 100) }];
  });
}

function formatSavings(audit: LighthouseAudit): string {
  const ms = audit.details?.overallSavingsMs;
  const bytes = audit.details?.overallSavingsBytes;
  if (typeof ms === "number" && ms >= 1) return `${(ms / 1000).toFixed(ms >= 1000 ? 1 : 2)}s`;
  if (typeof bytes === "number" && bytes >= 1) return `${Math.round(bytes / 1024)} KB`;
  return audit.displayValue ?? "—";
}

function toPriority(audit: LighthouseAudit): Opportunity["priority"] {
  const ms = audit.details?.overallSavingsMs ?? 0;
  if (ms >= 1000) return "High";
  if (ms >= 250) return "Medium";
  return "Low";
}

function formatItemDetail(item: Record<string, unknown>): string | undefined {
  const ms = typeof item.wastedMs === "number" ? `${Math.round(item.wastedMs)} ms` : null;
  const bytes = typeof item.wastedBytes === "number" ? `${Math.round(item.wastedBytes / 1024)} KB` : null;
  const detail = [bytes, ms].filter(Boolean).join(", ");
  return detail || undefined;
}

/** Pull the actual offending resource URLs (with wasted bytes/ms) from a Lighthouse audit's items. */
function extractResources(audit: LighthouseAudit, limit = 5): { url: string; detail?: string }[] {
  const items = audit.details?.items;
  if (!Array.isArray(items)) return [];
  const resources: { url: string; detail?: string }[] = [];
  for (const raw of items) {
    if (typeof raw !== "object" || raw === null) continue;
    const item = raw as Record<string, unknown>;
    const url =
      typeof item.url === "string" ? item.url : typeof item.source === "string" ? item.source : null;
    if (!url) continue;
    resources.push({ url, detail: formatItemDetail(item) });
    if (resources.length >= limit) break;
  }
  return resources;
}

function buildOpportunities(audits: Record<string, LighthouseAudit>, limit = 6): Opportunity[] {
  return Object.values(audits)
    .filter((audit) => audit.details?.type === "opportunity" && (audit.score ?? 1) < 0.9)
    .sort((a, b) => (b.details?.overallSavingsMs ?? 0) - (a.details?.overallSavingsMs ?? 0))
    .slice(0, limit)
    .map((audit) => ({
      title: audit.title ?? "Optimization opportunity",
      priority: toPriority(audit),
      savings: formatSavings(audit),
      affectedResources: Array.isArray(audit.details?.items) ? audit.details.items.length : 0,
      fix: audit.description ?? "",
      resources: extractResources(audit),
    }));
}

/** Render-blocking scripts/styles (url + ms delay to first paint), worst first. */
function buildRenderBlocking(audits: Record<string, LighthouseAudit>, limit = 8): RenderBlockingResource[] {
  const items = audits["render-blocking-resources"]?.details?.items;
  if (!Array.isArray(items)) return [];
  const out: RenderBlockingResource[] = [];
  for (const raw of items) {
    if (typeof raw !== "object" || raw === null) continue;
    const item = raw as Record<string, unknown>;
    if (typeof item.url !== "string") continue;
    out.push({ url: item.url, wastedMs: typeof item.wastedMs === "number" ? Math.round(item.wastedMs) : 0 });
  }
  return out.sort((a, b) => b.wastedMs - a.wastedMs).slice(0, limit);
}

const numeric = (audit: LighthouseAudit | undefined): number =>
  typeof audit?.numericValue === "number" ? Math.round(audit.numericValue) : 0;

const savedBytes = (audit: LighthouseAudit | undefined): number =>
  typeof audit?.details?.overallSavingsBytes === "number" ? Math.round(audit.details.overallSavingsBytes) : 0;

/** JS/main-thread cost diagnostics from Lighthouse diagnostic audits. */
function buildDiagnostics(audits: Record<string, LighthouseAudit>): PerfDiagnostics {
  return {
    renderBlocking: buildRenderBlocking(audits),
    bootupTimeMs: numeric(audits["bootup-time"]),
    mainThreadWorkMs: numeric(audits["mainthread-work-breakdown"]),
    unusedJsBytes: savedBytes(audits["unused-javascript"]),
    legacyJsBytes: savedBytes(audits["legacy-javascript"]),
    thirdPartyMs:
      typeof audits["third-party-summary"]?.details?.summary?.wastedMs === "number"
        ? Math.round(audits["third-party-summary"].details.summary.wastedMs)
        : 0,
  };
}

/**
 * Normalize a raw PageSpeed Insights response into the stable UI model.
 * Pure: same input → same output. Swap this to support other analyzers.
 */
export function normalizePageSpeed(raw: PageSpeedResponse, ctx: NormalizeContext): AuditReport {
  const { categories, audits } = raw.lighthouseResult;
  return {
    url: ctx.url,
    strategy: ctx.strategy,
    fetchedAt: ctx.fetchedAt,
    source: "live",
    scores: buildScores(categories),
    vitals: buildVitals(audits),
    opportunities: buildOpportunities(audits),
    timeline: buildTimeline(audits),
    diagnostics: buildDiagnostics(audits),
  };
}
