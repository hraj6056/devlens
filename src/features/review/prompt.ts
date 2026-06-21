import type { ReviewFile } from "./types";

/**
 * Build the multi-file React code-review prompt. The model reviews all files
 * together (so it can flag cross-file issues) and returns a full rewrite per
 * file. Categories mirror the review feature's UI model.
 */
export function buildReviewPrompt(files: ReviewFile[], lintContext?: string): string {
  const fileBlocks = files.map((f) => `FILE: ${f.name}\n\`\`\`tsx\n${f.code}\n\`\`\``).join("\n\n");
  const names = files.map((f) => `"${f.name}"`).join(", ");

  // Offline static analysis (oxc) already caught the cheap structural issues. Feed them
  // in so the model spends budget on deeper judgment, not re-deriving lint-grade nits.
  const staticBlock = lintContext?.trim()
    ? [
        "",
        "STATIC ANALYSIS (already found offline by DevLens — treat as known; go deeper, don't just restate):",
        lintContext.trim(),
        "",
      ]
    : [];

  return [
    "ROLE: You are a senior React engineer reviewing a feature for correctness and quality. Target: React 19 + TypeScript. Be specific and pragmatic — do not invent issues that aren't present.",
    "",
    `FILES TO REVIEW (${files.length}):`,
    fileBlocks,
    ...staticBlock,
    "",
    "Evaluate each file AND how they work together: unnecessary re-renders, memoization (only where it helps), state placement, effect usage and dependency arrays, performance, accessibility, maintainability, and cross-file architecture (prop drilling, duplicated logic, boundaries).",
    "",
    "INSTRUCTIONS:",
    `- Every finding must set \`file\` to the exact file name it concerns (one of: ${names}).`,
    "- Every finding must reference the EXACT identifier from that file (specific hook, prop, variable, JSX element, effect) — never generic statements.",
    "- Each suggestion is a concrete change (what to add/remove/replace), not advice.",
    "- Return a FULL rewritten version of EVERY file in `files` (same names), each compiling and applying the findings. If a file needs no change, return it unchanged.",
    "",
    "DESIRED OUTPUT: Return ONLY JSON (no markdown fences, no prose outside JSON) matching:",
    "{",
    '  "score": number (0-100 overall quality across all files),',
    '  "summary": string (2-3 sentences),',
    '  "findings": [{ "file": string, "category": "Re-renders"|"Memoization"|"State placement"|"Effects"|"Dependencies"|"Performance"|"Accessibility"|"Maintainability"|"Architecture", "severity": "High"|"Medium"|"Low", "issue": string, "suggestion": string }],',
    '  "files": [{ "name": string (same as input), "improvedCode": string (the full rewritten file) }],',
    '  "explanation": string (why the improved version is better)',
    "}",
    "If the code is already good, return few findings and a high score. Keep every improvedCode valid and complete.",
  ].join("\n");
}
