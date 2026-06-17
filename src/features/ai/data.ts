import type { AuditReport } from "@/src/features/audit/types";
import type { AiAnalysis, AiProblem, Severity } from "./types";

function severityFromPriority(priority: "High" | "Medium" | "Low"): Severity {
  return priority;
}

/**
 * Deterministic stub analysis derived from the report. Used when no
 * GEMINI_API_KEY is set, so the AI panel works end-to-end without a key.
 */
export function buildStubAnalysis(report: AuditReport): AiAnalysis {
  const perf = report.scores.find((s) => s.key === "performance")?.value ?? 0;
  const weakVitals = report.vitals.filter((v) => v.status !== "Good");

  const topProblems: AiProblem[] = report.opportunities.slice(0, 4).map((o) => ({
    title: o.title,
    detail: `${o.fix} Estimated savings: ${o.savings} across ${o.affectedResources} resource(s).`,
    severity: severityFromPriority(o.priority),
  }));

  const rootCauses = [
    ...report.opportunities.slice(0, 3).map((o) => o.title),
    ...weakVitals.map((v) => `${v.label} is ${v.status.toLowerCase()} (${v.value})`),
  ];

  return {
    source: "stub",
    summary: `Performance scores ${perf}/100 for ${report.url} (${report.strategy}). ${
      weakVitals.length
        ? `${weakVitals.map((v) => v.label).join(", ")} need attention.`
        : "Core Web Vitals are within healthy ranges."
    } Address the highest-savings opportunities first.`,
    topProblems,
    rootCauses: rootCauses.length ? rootCauses : ["No significant issues detected in this audit."],
    businessImpact:
      "Slow loads and layout shifts raise bounce rate and hurt conversion; weak vitals also reduce SEO ranking. Improving them directly lifts engagement and revenue.",
    codeExamples: [
      {
        title: "Defer non-critical JavaScript",
        language: "tsx",
        code: 'const Chart = dynamic(() => import("./chart"), { ssr: false });',
      },
      {
        title: "Size images to prevent layout shift",
        language: "tsx",
        code: '<Image src={src} width={640} height={360} alt="preview" />',
      },
    ],
    estimatedImprovements: weakVitals.length
      ? `Resolving the top opportunities could recover an estimated ${report.opportunities[0]?.savings ?? "noticeable"} and lift Performance toward 90+.`
      : "Marginal gains available; focus shifts to maintaining current scores.",
    priorityMatrix: report.opportunities.slice(0, 4).map((o) => ({
      action: o.title,
      impact: severityFromPriority(o.priority),
      effort: o.priority === "High" ? "Medium" : "Low",
    })),
  };
}
