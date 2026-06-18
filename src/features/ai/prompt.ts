import type { AuditReport } from "@/src/features/audit/types";

/**
 * Build the analysis prompt from a normalized audit report. Feeds the model the
 * ACTUAL offending resource URLs so it can pinpoint specific files and emit
 * concrete, copy-pasteable fixes instead of generic advice.
 * Structure: Role · Context · Metrics · Diagnostics · Opportunities (+resources) · Output.
 */
export function buildAnalysisPrompt(report: AuditReport): string {
  const scores = report.scores.map((s) => `${s.label}: ${s.value}/100`).join(", ");
  const vitals = report.vitals.map((v) => `${v.label} ${v.value} (${v.status})`).join(", ");
  const opportunities = report.opportunities.length
    ? report.opportunities
        .map((o) => {
          const head = `- [${o.priority}] ${o.title} — saves ${o.savings} (${o.affectedResources} resources)`;
          const resources = o.resources.length
            ? o.resources.map((r) => `    • ${r.url}${r.detail ? ` (${r.detail})` : ""}`).join("\n")
            : "    • (no specific resources reported)";
          return `${head}\n${resources}`;
        })
        .join("\n")
    : "None reported.";

  return [
    "ROLE: You are a senior frontend performance engineer reviewing a Lighthouse/PageSpeed audit for a developer who wants concrete, actionable fixes — not generic advice.",
    "",
    `CONTEXT: Audit of ${report.url} (${report.strategy} form factor).`,
    "",
    `METRICS — category scores: ${scores}.`,
    `DIAGNOSTICS — Core Web Vitals: ${vitals}.`,
    "",
    "OPPORTUNITIES (with the actual offending resources):",
    opportunities,
    "",
    "INSTRUCTIONS:",
    "- Reference the SPECIFIC resource URLs/files listed above by name in your problems and fixes.",
    "- Assume a modern stack (Next.js App Router + React + TypeScript). Give concrete, copy-pasteable code: real `next/image`, `next/dynamic`, `next/font`, `next.config`, `<script strategy>`, or component-level changes that target the named resources.",
    "- Quantify expected wins using the savings above. No vague tips like 'optimize images' — say exactly which image and how.",
    "- If a category is already strong, say so briefly instead of inventing problems.",
    "",
    "DESIRED OUTPUT: Return ONLY JSON (no markdown fences, no prose outside JSON) matching:",
    "{",
    '  "summary": string (2-3 sentences, name the biggest concrete lever),',
    '  "businessImpact": string (tie metrics to conversion/SEO/UX),',
    '  "estimatedImprovements": string (expected metric gains overall, referencing the savings),',
    '  "insights": [{',
    '    "category": string (short area label: "LCP"|"Bundle"|"Images"|"Caching"|"Fonts"|"Render"|...),',
    '    "title": string (the problem, concise),',
    '    "severity": "High"|"Medium"|"Low",',
    '    "detail": string (what is wrong — cite the SPECIFIC resource/file by name),',
    '    "rootCause": string (why it happens — concrete technical cause),',
    '    "fix": string (the action as one imperative line, e.g. "Serve hero.png via next/image with priority"),',
    '    "code": { "language": string, "snippet": string (real, complete, copy-pasteable patch) } | omit if no code applies,',
    '    "impact": "High"|"Medium"|"Low", "effort": "High"|"Medium"|"Low",',
    '    "metricGain": string (expected win, e.g. "LCP -1.2s" or "-240 KB JS")',
    "  }]",
    "}",
    "Each insight is a self-contained fix card: problem + why + the fix + optional code. Prefer 3-6 insights, ordered most impactful first. Include `code` whenever a concrete patch helps; omit it for config/infra-only fixes. Every snippet must be directly usable.",
  ].join("\n");
}
