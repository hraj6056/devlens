/**
 * Build the architecture prompt for a feature description.
 * Targets this project's conventions: Next.js App Router, feature-first, TypeScript.
 */
export function buildArchitecturePrompt(description: string): string {
  return [
    "ROLE: You are a senior frontend architect designing a feature for a Next.js 16 App Router + React 19 + TypeScript codebase that uses feature-first folders (src/features/<name>/), TanStack Query for server state, and Zustand for UI state.",
    "",
    `FEATURE REQUEST: ${description}`,
    "",
    "DESIRED OUTPUT: Return ONLY JSON (no markdown, no prose outside JSON) matching:",
    "{",
    '  "requirements": string[] (functional + non-functional),',
    '  "folderStructure": string (a text tree under src/features/<name>/, use newlines and indentation),',
    '  "componentTree": [{ "name": string, "description": string }],',
    '  "stateManagement": string (what is server state vs UI state, and where it lives),',
    '  "apiLayer": string[] (endpoints/route handlers, adapters, data flow),',
    '  "hooks": [{ "name": string, "purpose": string }],',
    '  "types": string[] (key TypeScript types/interfaces to define),',
    '  "testingStrategy": string[] (what to test and how),',
    '  "performanceConsiderations": string[] (rendering, code-splitting, caching)',
    "}",
    "BE SPECIFIC to this exact feature — name real components (PascalCase), real hooks (useX), real file paths, and concrete libraries/APIs. Avoid generic placeholders like 'Item' or 'Component'; use names derived from the feature. Note which components are Server vs Client. Prefer 3-7 items per array.",
  ].join("\n");
}
