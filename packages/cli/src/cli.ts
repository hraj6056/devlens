#!/usr/bin/env node
// @devlens/cli — shift-left perf tooling for CI / local hooks (Pillar 2).
//   devlens run <url>        headless audit (coverage + a11y + heap) → .devlens/history/
//   devlens gate <file...>   run the shared oxc lint rules; non-zero exit on errors
// Run via tsx (extensionless TS, like the bundler): `npm run cli -- <cmd>`.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { parseSync } from "@oxc-parser/wasm";
import { analyzeStats, statsSchema } from "@devlens/bundle";
import { runRuntimeAudit } from "@devlens/core";
import { runLintRules } from "@devlens/lint";
import { ANALYSIS_SCHEMA_VERSION, analysisReportSchema } from "@devlens/schema/analysis";
import { RUN_SCHEMA_VERSION, devLensRunSchema, runFilename, type DevLensRun } from "@devlens/schema/run";
import type { LintFinding } from "@devlens/schema/lint";
import { analyzeProject } from "./analyze";
import { traceClientBoundaries } from "./trace";

async function traceCommand(deps: string[]): Promise<void> {
  const results = await traceClientBoundaries(process.cwd(), deps.length ? deps : undefined);
  if (results.length === 0) {
    process.stdout.write("No traced heavy deps reach any route's client graph.\n");
    return;
  }
  process.stdout.write("\nCLIENT BOUNDARY TRACE\n=====================\n");
  for (const r of results) {
    process.stdout.write(
      `\n${r.dep}  →  ${r.route}${r.lazy ? "  [lazy: separate chunk]" : "  [entry bundle]"}\n` +
        `  ${r.chain.join("\n  ↓ ")}\n` +
        `  first "use client": ${r.firstClientBoundary ?? "(none — server-only path)"}\n`,
    );
  }
  process.stdout.write(`\n=====================\n${results.length} chain(s).\n`);
}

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

async function gateCommand(files: string[]): Promise<void> {
  let errors = 0;
  let warnings = 0;
  for (const file of files) {
    let source: string;
    try {
      source = await readFile(file, "utf8");
    } catch {
      process.stderr.write(`skip (unreadable): ${file}\n`);
      continue;
    }
    const result = parseSync(source, { sourceFilename: file, sourceType: "module" });
    const { findings } = runLintRules(result.program, source);
    for (const f of findings as LintFinding[]) {
      if (f.severity === "error") errors++;
      else if (f.severity === "warning") warnings++;
      process.stdout.write(
        `${f.severity === "error" ? "✖" : "⚠"} ${file}:${f.loc.line}:${f.loc.column}  ${f.ruleId}  ${f.message}\n`,
      );
    }
  }
  process.stderr.write(`\ngate: ${errors} error(s), ${warnings} warning(s) across ${files.length} file(s)\n`);
  if (errors > 0) process.exitCode = 1;
}

const kb = (b: number) => `${Math.round(b / 1024)} KB`;

async function assertCommand(statsPath: string, budgetKb: number): Promise<void> {
  const raw = await readFile(statsPath, "utf8");
  const parsed = statsSchema.safeParse(JSON.parse(raw));
  if (!parsed.success) {
    process.stderr.write(`error: ${statsPath} is not a valid webpack/Next stats.json\n`);
    process.exitCode = 1;
    return;
  }
  const report = analyzeStats(parsed.data);
  const budgetBytes = budgetKb * 1024;
  const over = report.initialBytes > budgetBytes;
  process.stdout.write(
    `initial JS: ${kb(report.initialBytes)} / budget ${budgetKb} KB · total ${kb(report.totalBytes)} · ` +
      `${over ? `OVER by ${kb(report.initialBytes - budgetBytes)}` : "within budget"}\n`,
  );
  if (over) process.exitCode = 1;
}

const KIND_TAG: Record<string, string> = {
  "thread-offload": "🧵 MAIN-THREAD OFF-LOAD",
  "dynamic-import": "📦 CODE-SPLITTING",
};

async function analyzeCommand(dir: string): Promise<void> {
  process.stderr.write(`Analyzing ${dir}…\n`);
  const { filesScanned, insights } = await analyzeProject(dir);
  // Import-chain traces for heavy deps (scans app/ routes from cwd).
  const clientBoundaries = await traceClientBoundaries(process.cwd());
  const report = analysisReportSchema.parse({
    schemaVersion: ANALYSIS_SCHEMA_VERSION,
    ts: new Date().toISOString(),
    root: dir,
    filesScanned,
    insights,
    clientBoundaries,
  });

  process.stdout.write(
    "\nDEVLENS ARCHITECTURAL INTELLIGENCE REPORT\n=========================================\n",
  );
  if (insights.length === 0) {
    process.stdout.write("No architectural insights — clean.\n");
  }
  for (const i of insights) {
    process.stdout.write(
      `\n[${i.id}] ${KIND_TAG[i.kind] ?? i.kind}\nFile:   ${i.file}:${i.line}${i.symbol ? `\nSymbol: ${i.symbol}` : ""}\nWhy:    ${i.message}\nAction: ${i.action}\n`,
    );
  }

  const dest = join(process.cwd(), ".devlens", "history");
  await mkdir(dest, { recursive: true });
  const file = join(dest, "analysis_latest.json");
  await writeFile(file, `${JSON.stringify(report, null, 2)}\n`);
  process.stdout.write(
    `\n=========================================\n${insights.length} insight(s) across ${filesScanned} files → ${file}\n`,
  );
}

async function main(argv: string[]): Promise<void> {
  const [cmd, ...rest] = argv;
  if (cmd === "run" && rest[0]) {
    await runCommand(rest[0]);
    return;
  }
  if (cmd === "analyze") {
    const di = rest.indexOf("--dir");
    const dir = di >= 0 ? rest[di + 1] : rest[0];
    await analyzeCommand(dir ?? "./src");
    return;
  }
  if (cmd === "gate" && rest.length > 0) {
    await gateCommand(rest);
    return;
  }
  if (cmd === "trace") {
    await traceCommand(rest);
    return;
  }
  if (cmd === "assert" && rest[0]) {
    const bi = rest.indexOf("--budget");
    const budget = bi >= 0 ? Number(rest[bi + 1]) : NaN;
    if (!Number.isFinite(budget)) {
      process.stderr.write("error: assert needs --budget <KB>\n");
      process.exitCode = 1;
      return;
    }
    await assertCommand(rest[0], budget);
    return;
  }
  process.stdout.write(
    "usage:\n" +
      "  devlens run <url>                           headless audit → .devlens/history/\n" +
      "  devlens gate <file...>                      oxc perf lints; exits 1 on errors\n" +
      "  devlens assert <stats.json> --budget <KB>   initial-JS budget gate; exits 1 if over\n" +
      "  devlens analyze --dir <dir>                 project AST analysis → .devlens/history/analysis_latest.json\n" +
      '  devlens trace [dep...]                      trace heavy deps from routes to their first "use client" boundary\n',
  );
}

main(process.argv.slice(2)).catch((err: unknown) => {
  process.stderr.write(`error: ${err instanceof Error ? err.message : String(err)}\n`);
  process.exitCode = 1;
});
