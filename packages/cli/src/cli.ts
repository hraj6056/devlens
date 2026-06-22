#!/usr/bin/env node
// @devlens/cli (M2.2 skeleton) — proves the workspace wiring + shared-schema reuse.
// Real headless runs (Lighthouse/coverage/a11y) land once packages/core extracts
// the puppeteer/CDP logic from app/api/audit-runner. For now this constructs and
// emits a valid repo-DB run record so the .devlens/history contract is exercised.
import { RUN_SCHEMA_VERSION, devLensRunSchema, runFilename, type DevLensRun } from "@devlens/schema/run";

function buildRun(url: string, gitSha?: string): DevLensRun {
  // Placeholder payload — packages/core will fill lighthouse/coverage/a11y.
  return devLensRunSchema.parse({
    schemaVersion: RUN_SCHEMA_VERSION,
    ts: new Date().toISOString(),
    gitSha,
    url,
  });
}

function main(argv: string[]): void {
  const [cmd, url] = argv;
  if (cmd === "run" && url) {
    const run = buildRun(url, process.env.GIT_SHA);
    process.stdout.write(`${JSON.stringify(run, null, 2)}\n`);
    process.stderr.write(`(skeleton) would write .devlens/history/${runFilename(run.ts)}\n`);
    return;
  }
  process.stdout.write(
    "usage: devlens run <url>   (M2.2 skeleton — headless engine pending packages/core)\n",
  );
}

main(process.argv.slice(2));
