export type WorkflowOptions = {
  /** How often the snapshot runs. */
  cadence: "daily" | "weekly" | "on-push";
  /** Directory `devlens analyze` scans for architectural insights. */
  analyzeDir: string;
  /** Optional deployed URLs to audit at runtime via `devlens run` (coverage/a11y/heap). */
  runUrls: string[];
  /** Branch the snapshot commits back to. */
  baseBranch: string;
};

const CADENCE_TRIGGER: Record<WorkflowOptions["cadence"], string> = {
  daily: `  schedule:
    - cron: "0 0 * * *" # nightly, midnight UTC
  workflow_dispatch: {}`,
  weekly: `  schedule:
    - cron: "0 0 * * 1" # weekly, Monday 00:00 UTC
  workflow_dispatch: {}`,
  "on-push": `  push:
    branches: [BASE]
  workflow_dispatch: {}`,
};

/**
 * Generate the DevLens snapshot workflow — the GitOps half of the loop. It runs
 * the DevLens CLI in CI and commits `.devlens/history/*.json` back to the repo;
 * the dashboard's repo picker then reads that folder via the GitHub contents API.
 * No DevLens backend. Mirrors the repo's own `.github/workflows/devlens-cron.yml`.
 *
 * Invokes the CLI through the repo's `npm run cli` script (tsx — the package's bin
 * is TypeScript), so this runs in the DevLens monorepo or any repo that vendors the
 * CLI + a `cli` script. Swap to `npx @devlens/cli` once the package is published.
 */
export function buildDevLensWorkflow({ cadence, analyzeDir, runUrls, baseBranch }: WorkflowOptions): string {
  const trigger = CADENCE_TRIGGER[cadence].replaceAll("BASE", baseBranch);
  const dir = analyzeDir.trim() || "./src";
  const urls = runUrls.map((u) => u.trim()).filter(Boolean);

  // `devlens run` audits one URL per invocation, so emit a step per URL.
  const runStep = urls.length
    ? urls
        .map(
          (u) => `
      - name: Runtime audit — ${u}
        run: npm run cli -- run ${JSON.stringify(u)}`,
        )
        .join("") + "\n"
    : "";

  const envBlock = urls.length
    ? ""
    : `
    env:
      PUPPETEER_SKIP_CHROMIUM_DOWNLOAD: "true" # analyze is static AST — no browser`;

  return `name: DevLens Snapshot

on:
${trigger}

permissions:
  contents: write # commit the .devlens/history ledger back

jobs:
  snapshot:
    runs-on: ubuntu-latest${envBlock}
    steps:
      - name: Checkout
        uses: actions/checkout@v4

      - name: Setup Node
        uses: actions/setup-node@v4
        with:
          node-version: 24
          cache: npm

      - name: Install deps
        run: npm ci

      - name: Architectural analysis (static)
        run: npm run cli -- analyze --dir ${dir}
${runStep}
      - name: Commit ledger (if changed)
        run: |
          git config user.name "devlens-bot"
          git config user.email "bot@devlens.app"
          git add .devlens/history/*.json
          if git diff --cached --quiet; then
            echo "No DevLens changes — nothing to snapshot."
          else
            git commit -m "chore: DevLens snapshot [skip ci]"
            git push origin HEAD:${baseBranch}
          fi
`;
}
