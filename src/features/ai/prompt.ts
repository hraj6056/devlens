import type { AuditReport } from "@/src/features/audit/types";

/**
 * Build the analysis prompt from a normalized audit report.
 * Structure: Role · Context · Metrics · Diagnostics · Opportunities · Desired output.
 */
export function buildAnalysisPrompt(report: AuditReport): string {
  const scores = report.scores.map((s) => `${s.label}: ${s.value}/100`).join(", ");
  const vitals = report.vitals.map((v) => `${v.label} ${v.value} (${v.status})`).join(", ");
  const opportunities = report.opportunities.length
    ? report.opportunities
        .map((o) => `- [${o.priority}] ${o.title} — saves ${o.savings}, ${o.affectedResources} resources`)
        .join("\n")
    : "None reported.";

  return [
    "ROLE: You are a senior frontend performance engineer reviewing a Lighthouse/PageSpeed audit.",
    "",
    `CONTEXT: Audit of ${report.url} (${report.strategy} form factor), fetched ${report.fetchedAt}.`,
    "",
    `METRICS — category scores: ${scores}.`,
    `DIAGNOSTICS — Core Web Vitals: ${vitals}.`,
    "",
    "OPPORTUNITIES:",
    opportunities,
    "",
    "DESIRED OUTPUT: Return ONLY JSON matching this shape (no markdown, no prose outside JSON):",
    "{",
    '  "summary": string (2-3 sentence executive summary),',
    '  "topProblems": [{ "title": string, "detail": string, "severity": "High"|"Medium"|"Low" }],',
    '  "rootCauses": string[] (concrete technical causes),',
    '  "businessImpact": string (tie metrics to conversion/SEO/UX),',
    '  "codeExamples": [{ "title": string, "language": string, "code": string }] (actionable fixes),',
    '  "estimatedImprovements": string (expected metric gains),',
    '  "priorityMatrix": [{ "action": string, "impact": "High"|"Medium"|"Low", "effort": "High"|"Medium"|"Low" }]',
    "}",
    "Be specific to the metrics above. Prefer 3-5 items per array.",
  ].join("\n");
}
