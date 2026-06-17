import type { ArchitecturePlan } from "./types";

const FILLER = new Set(["build", "a", "an", "the", "with", "create", "make", "app", "page", "feature"]);

function slugify(description: string): string {
  const words = description
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .split(/\s+/)
    .filter((word) => word && !FILLER.has(word));
  return words.slice(0, 2).join("-") || "feature";
}

/**
 * Deterministic stub architecture plan, used when no GEMINI_API_KEY is set.
 * Mirrors this project's feature-first conventions so output is realistic.
 */
export function buildStubPlan(description: string): ArchitecturePlan {
  const slug = slugify(description);
  return {
    source: "stub",
    feature: description,
    requirements: [
      `Render the "${description}" feature within the App Router shell`,
      "Handle loading, empty, and error states",
      "Be responsive and keyboard accessible",
      "Persist or fetch data through a typed service layer",
    ],
    folderStructure: [
      `src/features/${slug}/`,
      "├── components/",
      "├── hooks/",
      "├── api/",
      "├── store.ts",
      "├── schema.ts",
      "├── types.ts",
      "└── data.ts",
    ].join("\n"),
    componentTree: [
      { name: `${slug}-view`, description: "Top-level feature container (Server Component where possible)" },
      { name: `${slug}-list`, description: "Renders items; client only if interactive" },
      { name: `${slug}-item`, description: "Presentational leaf component" },
    ],
    stateManagement:
      "Server data via TanStack Query (useQuery/useMutation against route handlers). UI state (filters, selection, modals) via a Zustand store in the feature folder. Keep the server cache out of Zustand.",
    apiLayer: [
      "Route handler under app/api/<feature>/route.ts with Zod-validated input",
      "Adapter normalizes external responses into a stable UI model",
      "Service module wraps fetch with timeout + typed errors",
    ],
    hooks: [
      {
        name: `use${slug.replace(/-/g, "")}`,
        purpose: "Encapsulate data fetching + mutation for the feature",
      },
    ],
    types: [`${slug}Item`, `${slug}Request`, `${slug}Response`],
    testingStrategy: [
      "Unit-test the adapter/normalization with fixture data",
      "Test the Zod schemas reject malformed input",
      "Component tests for loading/empty/error states",
    ],
    performanceConsiderations: [
      "Keep client components at interactive leaves",
      "Lazy-load heavy or below-the-fold UI with dynamic import",
      "Memoize derived lists; stable keys to avoid re-renders",
    ],
  };
}
