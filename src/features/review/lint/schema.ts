import { z } from "zod";

/**
 * Offline-lint contract — single source of truth for the oxc worker, the /review UI,
 * and the Gemini context compiler. Lives here for the 2.1 spike; migrates to
 * `packages/schema/lint.ts` in the 2.2 monorepo split (same shape).
 */

/** 2.1 rule set — high-precision, low false-positive. Add rules, don't loosen these. */
export const LINT_RULE_IDS = [
  "inline-prop-ref", // object/array/fn literal as prop → new ref every render
  "missing-list-key", // .map() → JSX with no key prop
  "index-as-key", // key={i}/key={index} — unstable across reorders
  "hook-deps", // useEffect/useMemo/useCallback: missing or unstable-ref deps
] as const;

export const ruleIdSchema = z.enum(LINT_RULE_IDS);
export const severitySchema = z.enum(["error", "warning", "info"]);
export const categorySchema = z.enum(["render-perf", "correctness", "hooks"]);

export type LintSeverity = z.infer<typeof severitySchema>;

/** 1-based line, 0-based column (CodeMirror convention). oxc emits byte-offset spans
 *  (start/end); the worker converts offset→line/col against the source. */
export const lintLocationSchema = z.object({
  line: z.number().int().positive(),
  column: z.number().int().nonnegative(),
  endLine: z.number().int().positive(),
  endColumn: z.number().int().nonnegative(),
});

export const lintFindingSchema = z.object({
  ruleId: ruleIdSchema,
  severity: severitySchema,
  category: categorySchema,
  message: z.string(),
  loc: lintLocationSchema,
  snippet: z.string().max(280), // offending slice — UI hover + Gemini context (token-capped)
  suggestion: z.string().optional(), // textual hint, NOT an autofix (2.1 is read-only)
  docsUrl: z.string().url().optional(),
});
export type LintFinding = z.infer<typeof lintFindingSchema>;

/** Worker protocol — plain JSON, structured-clone safe (never the wasm ParseResult). */
export const lintRequestSchema = z.object({
  filename: z.string(), // drives oxc parse mode (.tsx/.jsx/.ts) + display
  code: z.string(),
  ruleIds: z.array(ruleIdSchema).optional(), // subset to run; default = all
});
export type LintRequest = z.infer<typeof lintRequestSchema>;

export const lintResponseSchema = z.object({
  filename: z.string(),
  findings: z.array(lintFindingSchema),
  parseMs: z.number(),
  truncated: z.boolean(), // finding cap hit — logged, never silently dropped
  error: z.string().nullable(), // parse failure → [] findings + message, never throw to UI
});
export type LintResponse = z.infer<typeof lintResponseSchema>;

/** Hard cap so a pathological file can't flood the UI / Gemini context. */
export const MAX_FINDINGS = 200;

/** Compact findings into dense per-line context for the Gemini refactor prompt. */
export function toGeminiContext(findings: LintFinding[]): string {
  return findings.map((f) => `- [${f.ruleId} @ ${f.loc.line}:${f.loc.column}] ${f.message}`).join("\n");
}
