/**
 * Build the React code-review prompt. Categories mirror the review feature's UI model.
 */
export function buildReviewPrompt(code: string): string {
  return [
    "ROLE: You are a senior React engineer reviewing a component for correctness and quality. Target: React 19 + TypeScript. Be specific and pragmatic — do not invent issues that aren't present.",
    "",
    "COMPONENT TO REVIEW:",
    "```tsx",
    code,
    "```",
    "",
    "Evaluate: unnecessary re-renders, memoization (use only where it helps), state placement, effect usage and dependency arrays, performance, accessibility, and maintainability.",
    "",
    "INSTRUCTIONS:",
    "- Every finding must reference the EXACT identifier from the code above (the specific hook, prop, variable, JSX element, or effect) — never generic statements.",
    "- Each suggestion should be a concrete change (what to add/remove/replace), not advice.",
    "- `improvedCode` must be the FULL rewritten component that actually applies every finding and compiles.",
    "",
    "DESIRED OUTPUT: Return ONLY JSON (no markdown fences, no prose outside JSON) matching:",
    "{",
    '  "score": number (0-100 overall quality),',
    '  "summary": string (2-3 sentences),',
    '  "findings": [{ "category": "Re-renders"|"Memoization"|"State placement"|"Effects"|"Dependencies"|"Performance"|"Accessibility"|"Maintainability", "severity": "High"|"Medium"|"Low", "issue": string, "suggestion": string }],',
    '  "improvedCode": string (the full rewritten component applying your suggestions),',
    '  "explanation": string (why the improved version is better)',
    "}",
    "If the code is already good, return few findings and a high score. Keep improvedCode valid and complete.",
  ].join("\n");
}
