import type { LintFinding } from "./lint";

/**
 * Format lint findings as compact text for an AI prompt. Lives apart from lint.ts so
 * importers (the /review client) don't pull lint.ts's zod schemas into the bundle —
 * webpack can't tree-shake the sibling `export const … = z.enum(…)` (impure call init),
 * so this zod-free module is the clean split. Depends only on the LintFinding type.
 */
export function toGeminiContext(findings: LintFinding[]): string {
  return findings.map((f) => `- [${f.ruleId} @ ${f.loc.line}:${f.loc.column}] ${f.message}`).join("\n");
}
