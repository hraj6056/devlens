/**
 * Build the system-design prompt for a product/page description.
 * Asks for a Mermaid flowchart plus the standard FE system-design sections.
 */
export function buildSystemDesignPrompt(description: string): string {
  return [
    "ROLE: You are a staff frontend engineer producing a frontend system design focused on latency: data-fetching boundaries, caching (SWR / edge / service worker), prefetching, and batching to keep the main thread free. Target stack: Next.js 16 App Router, React 19, TypeScript.",
    "",
    `SYSTEM TO DESIGN: ${description}`,
    "",
    "DESIRED OUTPUT: Return ONLY JSON (no markdown fences, no prose outside JSON) matching:",
    "{",
    '  "architecture": string (high-level approach, rendering strategy SSR/SSG/ISR/streaming),',
    '  "diagram": string (a VALID Mermaid flowchart, e.g. "flowchart TD\\n  A[Client] --> B[CDN]"; use \\n for newlines; nodes for client, edge/CDN, server, data sources; keep under ~12 nodes),',
    '  "routing": string[] (routes, layouts, dynamic segments),',
    '  "caching": string[] (browser, CDN, server, query cache),',
    '  "prefetching": string[],',
    '  "pagination": string[] (infinite scroll, cursor, windowing),',
    '  "errorBoundaries": string[] (where and what fallback),',
    '  "lazyLoading": string[] (code-split + media),',
    '  "folderStructure": string (feature-first text tree, use newlines),',
    '  "dataFlow": string (how data moves from source to UI),',
    '  "tradeoffs": [{ "choice": string, "tradeoff": string }]',
    "}",
    "BE SPECIFIC to this exact system — name real routes, components, caching keys, and concrete libraries/APIs (not generic placeholders). Tie each tradeoff to a decision you actually made for THIS system. 3-7 items per array. Ensure the Mermaid syntax parses.",
  ].join("\n");
}
