import type { AuditReport, AuditScore, AuditStrategy, CoreVital, Opportunity, TimelinePoint } from "./types";

export const auditScores: AuditScore[] = [
  { key: "performance", label: "Performance", value: 86, delta: "+12 from last run" },
  { key: "accessibility", label: "Accessibility", value: 94, delta: "Stable" },
  { key: "bestPractices", label: "Best Practices", value: 91, delta: "+4 from last run" },
  { key: "seo", label: "SEO", value: 98, delta: "Ready" },
];

export const coreVitals: CoreVital[] = [
  { label: "LCP", value: "2.1s", status: "Good" },
  { label: "CLS", value: "0.04", status: "Good" },
  { label: "INP", value: "184ms", status: "Needs work" },
  { label: "TTFB", value: "490ms", status: "Good" },
  { label: "FCP", value: "1.3s", status: "Good" },
];

export const opportunities: Opportunity[] = [
  {
    title: "Trim unused JavaScript from route bundles",
    priority: "High",
    savings: "420 KB",
    affectedResources: 7,
    fix: "Split dashboard-only charts and defer the AI report panel until after audit results load.",
  },
  {
    title: "Serve responsive images for report previews",
    priority: "High",
    savings: "1.2s LCP",
    affectedResources: 4,
    fix: "Use Next image sizing with explicit dimensions for preview captures and thumbnails.",
  },
  {
    title: "Reduce third-party script contention",
    priority: "Medium",
    savings: "280 ms INP",
    affectedResources: 3,
    fix: "Move analytics to idle loading and keep the audit runner free of blocking scripts.",
  },
];

export const performanceTimeline: TimelinePoint[] = [
  { label: "FCP", value: 24 },
  { label: "TTFB", value: 18 },
  { label: "LCP", value: 57 },
  { label: "INP", value: 41 },
  { label: "CLS", value: 12 },
];

/**
 * Stub audit report used when no PageSpeed API key is configured.
 * Same shape as a live report so the UI is identical either way.
 */
export function buildStubReport(url: string, strategy: AuditStrategy, fetchedAt: string): AuditReport {
  return {
    url,
    strategy,
    fetchedAt,
    source: "stub",
    scores: auditScores,
    vitals: coreVitals,
    opportunities,
    timeline: performanceTimeline,
  };
}
