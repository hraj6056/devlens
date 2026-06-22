#!/usr/bin/env node
// @devlens/cli — headless audit runner for CI / local (Pillar 2, shift-left).
// `devlens run <url>` runs the shared @devlens/core engine (puppeteer: coverage +
// a11y + heap) and writes a versioned record to .devlens/history/ — the repo-as-DB
// the dashboard reads back. Uses local Chrome when not on Lambda.
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { runRuntimeAudit } from "@devlens/core";
import { RUN_SCHEMA_VERSION, devLensRunSchema, runFilename, type DevLensRun } from "@devlens/schema/run";

async function runCommand(url: string): Promise<void> {
  process.stderr.write(`Running headless audit on ${url}…\n`);
  const runtime = await runRuntimeAudit(url);

  const run: DevLensRun = devLensRunSchema.parse({
    schemaVersion: RUN_SCHEMA_VERSION,
    ts: new Date().toISOString(),
    gitSha: process.env.GIT_SHA,
    url,
    runtime,
  });

  const dir = join(process.cwd(), ".devlens", "history");
  await mkdir(dir, { recursive: true });
  const file = join(dir, runFilename(run.ts));
  await writeFile(file, `${JSON.stringify(run, null, 2)}\n`);

  process.stdout.write(`Wrote ${file}\n`);
  process.stderr.write(
    `a11y: ${runtime.accessibility.violations.length} violations, ${runtime.accessibility.passes} passes · ` +
      `coverage: ${runtime.coverage.length} files, ${Math.round(runtime.totalUnusedBytes / 1024)}KB unused · ` +
      `heap: ${Math.round(runtime.heap.jsHeapUsed / 1024 / 1024)}MB\n`,
  );
}

async function main(argv: string[]): Promise<void> {
  const [cmd, url] = argv;
  if (cmd === "run" && url) {
    await runCommand(url);
    return;
  }
  process.stdout.write("usage: devlens run <url>   (headless audit → .devlens/history/run_<ts>.json)\n");
}

main(process.argv.slice(2)).catch((err: unknown) => {
  process.stderr.write(`error: ${err instanceof Error ? err.message : String(err)}\n`);
  process.exitCode = 1;
});
