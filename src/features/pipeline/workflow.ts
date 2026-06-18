export type WorkflowOptions = {
  /** URLs to audit on each PR (e.g. a preview deployment). */
  urls: string[];
  /** Lighthouse form factor. */
  formFactor: "mobile" | "desktop";
  /** Base branch PRs target. */
  baseBranch: string;
};

/**
 * Generate a ready-to-commit GitHub Actions workflow that runs Lighthouse on
 * every pull request via treosh/lighthouse-ci-action and posts the results as
 * an artifact + temporary public report. Static-friendly: no DevLens backend.
 */
export function buildAuditWorkflow({ urls, formFactor, baseBranch }: WorkflowOptions): string {
  const cleaned = urls.map((u) => u.trim()).filter(Boolean);
  const urlBlock = (cleaned.length ? cleaned : ["https://your-preview-url.example.com"])
    .map((u) => `            ${u}`)
    .join("\n");
  const preset = formFactor === "desktop" ? "\n          configPath: ./lighthouserc.json" : "";

  return `name: DevLens Lighthouse Audit

on:
  pull_request:
    branches: [${baseBranch}]

# Cancel superseded runs on the same PR.
concurrency:
  group: devlens-\${{ github.workflow }}-\${{ github.ref }}
  cancel-in-progress: true

jobs:
  lighthouse:
    name: Audit (${formFactor})
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Run Lighthouse
        uses: treosh/lighthouse-ci-action@v12
        with:
          urls: |
${urlBlock}
          uploadArtifacts: true
          temporaryPublicStorage: true${preset}
`;
}

/** Companion config emitted only for the desktop preset. */
export function buildLighthouseConfig(formFactor: "mobile" | "desktop"): string | null {
  if (formFactor !== "desktop") return null;
  return `{
  "ci": {
    "collect": {
      "settings": { "preset": "desktop" }
    },
    "assert": {
      "assertions": {
        "categories:performance": ["warn", { "minScore": 0.9 }],
        "categories:accessibility": ["error", { "minScore": 0.9 }],
        "categories:best-practices": ["warn", { "minScore": 0.9 }],
        "categories:seo": ["warn", { "minScore": 0.9 }]
      }
    }
  }
}
`;
}
