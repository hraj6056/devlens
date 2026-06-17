import type { SystemDesign } from "./types";

/**
 * Deterministic stub system design, used when no GEMINI_API_KEY is set.
 * Includes a valid Mermaid flowchart so the diagram renders without a key.
 */
export function buildStubDesign(description: string): SystemDesign {
  return {
    source: "stub",
    system: description,
    architecture:
      "Server Components render the shell and above-the-fold content (SSR/streaming); interactive widgets hydrate as Client Components. Static, cacheable sections use ISR; personalized data is fetched at request time.",
    diagram: [
      "flowchart TD",
      "  U[User] --> CDN[CDN / Edge]",
      "  CDN --> APP[Next.js App Router]",
      "  APP --> RSC[Server Components]",
      "  APP --> CC[Client Components]",
      "  RSC --> API[Route Handlers]",
      "  CC --> Q[TanStack Query]",
      "  Q --> API",
      "  API --> DB[(Data Source)]",
    ].join("\n"),
    routing: [
      "App Router with nested layouts for shared chrome",
      "Dynamic segments for detail pages (e.g. /title/[id])",
      "Parallel/intercepting routes for modals where useful",
    ],
    caching: [
      "CDN caching for static and ISR responses",
      "Route handler responses cached where data tolerates staleness",
      "TanStack Query client cache with sensible staleTime",
    ],
    prefetching: [
      "Link prefetch for in-viewport navigation targets",
      "Prefetch detail data on hover/focus of cards",
    ],
    pagination: ["Cursor-based pagination for feeds", "Windowing/virtualization for long lists"],
    errorBoundaries: [
      "Route-level error.tsx with retry",
      "Section-level boundaries so one widget failing doesn't blank the page",
    ],
    lazyLoading: [
      "Dynamic import for below-the-fold and heavy widgets",
      "Responsive images with explicit dimensions to avoid layout shift",
    ],
    folderStructure: [
      "src/features/<system>/",
      "├── components/",
      "├── hooks/",
      "├── api/",
      "├── store.ts",
      "└── types.ts",
    ].join("\n"),
    dataFlow:
      "Route handlers/adapters normalize upstream data into a stable UI model; Server Components read it directly, Client Components consume it via TanStack Query. UI state stays in Zustand.",
    tradeoffs: [
      {
        choice: "SSR + streaming",
        tradeoff: "Faster perceived load and SEO, but more server cost than pure static.",
      },
      { choice: "Cursor pagination", tradeoff: "Stable under inserts, but no random page access." },
    ],
  };
}
