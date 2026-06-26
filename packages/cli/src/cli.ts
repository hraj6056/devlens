#!/usr/bin/env node
// @devlens/cli — shift-left perf tooling for CI / local hooks (Pillar 2).
//   devlens run <url>        headless audit (coverage + a11y + heap) → .devlens/history/
//   devlens gate <file...>   run the shared oxc lint rules; non-zero exit on errors
// Run via tsx (extensionless TS, like the bundler): `npm run cli -- <cmd>`.
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { parseSync } from "@oxc-parser/wasm";
import { analyzeStats, statsSchema } from "@devlens/bundle";
import { runRuntimeAudit, runSessionAudit } from "@devlens/core";
import { runLintRules } from "@devlens/lint";
import { sessionConfigSchema, type SessionConfig } from "@devlens/schema/session";
import { ANALYSIS_SCHEMA_VERSION, analysisReportSchema } from "@devlens/schema/analysis";
import {
  CHECK_SCHEMA_VERSION,
  checkResultSchema,
  DEFAULT_DEVLENS_CONFIG,
  devLensConfigSchema,
  DEVLENSRC_FILENAME,
  type CheckViolation,
  type DevLensConfig,
} from "@devlens/schema/config";
import {
  RUN_SCHEMA_VERSION,
  devLensRunSchema,
  parseRun,
  runFilename,
  type DevLensRun,
} from "@devlens/schema/run";
import type { LintFinding } from "@devlens/schema/lint";
import { analyzeProject } from "./analyze";
import { explainInsights } from "./explain";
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

async function runCommand(url: string | undefined, sessionPath?: string): Promise<void> {
  // With --session, the target comes from the fixture unless an explicit URL overrides it.
  let session: SessionConfig | undefined;
  if (sessionPath) {
    session = sessionConfigSchema.parse(JSON.parse(await readFile(sessionPath, "utf8")));
  }
  const target = url ?? session?.targetUrl;
  if (!target) {
    process.stderr.write("error: run needs a <url> or a --session file with a targetUrl.\n");
    process.exitCode = 1;
    return;
  }

  process.stderr.write(`Running headless audit on ${target}…\n`);
  const runtime = await runRuntimeAudit(target);

  if (session) {
    process.stderr.write(
      `Profiling session: ${session.steps.length} step(s) × ${session.iterations} iteration(s)…\n`,
    );
    runtime.sessionLeaks = await runSessionAudit(session);
  }

  const run: DevLensRun = devLensRunSchema.parse({
    schemaVersion: RUN_SCHEMA_VERSION,
    ts: new Date().toISOString(),
    gitSha: process.env.GIT_SHA,
    url: target,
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
  if (runtime.sessionLeaks) {
    const s = runtime.sessionLeaks;
    const leaked = s.hotspots.reduce((n, h) => n + h.bytes, 0);
    const tl = s.memoryTimeline ?? [];
    const slope = tl.length >= 2 ? tl[tl.length - 1] - tl[0] : 0;
    process.stderr.write(
      `session leaks: ${s.hotspots.length} hotspot(s), ${kb(leaked)} retained post-GC over ${s.iterations} iteration(s)` +
        (tl.length >= 2 ? ` · heap ${slope >= 0 ? "+" : ""}${kb(slope)} across the loop` : "") +
        `\nblocking calls: ${(s.blockingCalls ?? []).length} (${
          (s.blockingCalls ?? [])
            .map((b) => b.kind)
            .filter((k, i, a) => a.indexOf(k) === i)
            .join(", ") || "none"
        })\n`,
    );
  }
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
const mb = (b: number) => `${(b / 1024 / 1024).toFixed(2)} MB`;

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

async function analyzeCommand(dir: string, explain: boolean): Promise<void> {
  process.stderr.write(`Analyzing ${dir}…\n`);
  const { filesScanned, insights: rawInsights } = await analyzeProject(dir);

  // --explain: ground each insight in the real source and ask Gemini for a paste-able fix.
  // No key → degrade gracefully to the standard (non-AI) report; never error out.
  let insights = rawInsights;
  if (explain && insights.length > 0) {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (apiKey) {
      process.stderr.write(`Explaining ${insights.length} insight(s) via Gemini…\n`);
      insights = await explainInsights(insights, dir, apiKey, (m) => process.stderr.write(`${m}\n`));
    } else {
      process.stderr.write("note: --explain given but no GEMINI_API_KEY — emitting the standard report.\n");
    }
  }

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
    if (i.ai) {
      process.stdout.write(
        `\nAI explanation:\n  ${i.ai.explanation}\n\nAI fix (${i.ai.path}) — drop-in replacement:\n${i.ai.fix}\n`,
      );
    }
  }

  const dest = join(process.cwd(), ".devlens", "history");
  await mkdir(dest, { recursive: true });
  const file = join(dest, "analysis_latest.json");
  await writeFile(file, `${JSON.stringify(report, null, 2)}\n`);
  process.stdout.write(
    `\n=========================================\n${insights.length} insight(s) across ${filesScanned} files → ${file}\n`,
  );
}

/** Load `.devlensrc.json` (strict-validated) or fall back to defaults. Throws on a malformed file. */
async function loadConfig(root: string): Promise<DevLensConfig> {
  try {
    const raw = await readFile(join(root, DEVLENSRC_FILENAME), "utf8");
    return devLensConfigSchema.parse(JSON.parse(raw));
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return DEFAULT_DEVLENS_CONFIG;
    throw err; // bad JSON / unknown key / wrong type → surface, don't silently pass
  }
}

/**
 * `devlens check` — architecture-invariant gate. Reads the latest static (analysis_latest)
 * and runtime (run_*) ledgers, evaluates them against `.devlensrc.json`, writes a structured
 * verdict to check_latest.json (for the dashboard banner), and exits 1 on any breach. This is
 * the "freeze the line" command: a leaked heavy dep or blocking compute loop fails the build.
 */
async function checkCommand(): Promise<void> {
  const root = process.cwd();
  const histDir = join(root, ".devlens", "history");
  const config = await loadConfig(root);

  let analysis;
  try {
    analysis = analysisReportSchema.parse(
      JSON.parse(await readFile(join(histDir, "analysis_latest.json"), "utf8")),
    );
  } catch {
    process.stderr.write("error: no analysis ledger. Run `devlens analyze --dir ./src` first.\n");
    process.exitCode = 1;
    return;
  }

  const violations: CheckViolation[] = [];

  // 1. Static entry-bundle leaks — heavy deps that ride the route's synchronous entry graph.
  const leaks = (analysis.clientBoundaries ?? []).filter((b) => !b.lazy);
  if (leaks.length > config.maxEntryBundleLeaks) {
    for (const l of leaks) {
      violations.push({
        rule: "entry-bundle-leak",
        message: `heavy dep "${l.dep}" is in the static entry graph for ${l.route}`,
        detail: l.chain.join(" → "),
      });
    }
  }

  // 2. Main-thread blocking compute — every thread-offload insight, unless explicitly allowed.
  if (!config.allowThreadBlockingCompute) {
    for (const i of analysis.insights.filter((i) => i.kind === "thread-offload")) {
      violations.push({
        rule: "thread-blocking-compute",
        message: `${i.symbol ?? "compute"} at ${i.file}:${i.line}`,
        detail: i.message,
      });
    }
  }

  // 3. Load-time memory ceiling — aggregate heap retention from the most recent runtime ledger.
  const runFiles = (await readdir(histDir).catch(() => [])).filter((f) => f.startsWith("run_")).sort();
  const latestRun = runFiles.at(-1);
  if (latestRun) {
    const run = parseRun(JSON.parse(await readFile(join(histDir, latestRun), "utf8")));
    const memBytes = (run.runtime?.memoryHotspots ?? []).reduce((acc, h) => acc + h.bytes, 0);
    if (memBytes > config.maxLoadTimeMemoryBytes) {
      violations.push({
        rule: "memory-ceiling",
        message: `load-time heap retention ${mb(memBytes)} exceeds ceiling ${mb(config.maxLoadTimeMemoryBytes)}`,
      });
    }
  } else {
    process.stderr.write("note: no runtime ledger — skipping memory invariant (run `devlens run <url>`).\n");
  }

  // 4. Bundle-size regression ratchet — compare the latest run's total JS against the previous
  // committed run. Catches the commit that grows the bundle, even if still under the ceiling.
  if (config.failOnRegression) {
    if (runFiles.length >= 2) {
      const curr = parseRun(JSON.parse(await readFile(join(histDir, runFiles[runFiles.length - 1]), "utf8")));
      const prev = parseRun(JSON.parse(await readFile(join(histDir, runFiles[runFiles.length - 2]), "utf8")));
      const currBytes = curr.runtime?.totalBytes ?? 0;
      const prevBytes = prev.runtime?.totalBytes ?? 0;
      const delta = currBytes - prevBytes;
      if (delta > config.regressionToleranceBytes) {
        violations.push({
          rule: "bundle-regression",
          message: `total JS grew ${kb(delta)} vs the previous run (${kb(prevBytes)} → ${kb(currBytes)})`,
          detail: `tolerance ${kb(config.regressionToleranceBytes)} · baseline ${prev.ts}`,
        });
      }
    } else {
      process.stderr.write("note: <2 runs in history — skipping regression ratchet (need a baseline).\n");
    }
  }

  const result = checkResultSchema.parse({
    schemaVersion: CHECK_SCHEMA_VERSION,
    ts: new Date().toISOString(),
    passed: violations.length === 0,
    violations,
    config,
  });
  await mkdir(histDir, { recursive: true });
  await writeFile(join(histDir, "check_latest.json"), `${JSON.stringify(result, null, 2)}\n`);

  if (violations.length > 0) {
    process.stdout.write("\n🛑 DevLens architecture assertion FAILED:\n");
    for (const v of violations) process.stdout.write(`  - [${v.rule}] ${v.message}\n`);
    process.stdout.write(`\nFound ${violations.length} regression(s). Failing build.\n`);
    process.exitCode = 1;
    return;
  }
  process.stdout.write("✅ DevLens architectural invariants passed — clear to merge.\n");
}

/**
 * Render the latest analysis's Gemini fixes as a Markdown remediation report (stdout) —
 * the body for an auto-remediation PR. Each entry: where, why, and a paste-able drop-in fix.
 * Exits 1 with no output when there are no AI suggestions, so a CI step can branch on it.
 */
async function remediationCommand(): Promise<void> {
  const histDir = join(process.cwd(), ".devlens", "history");
  let report;
  try {
    report = analysisReportSchema.parse(
      JSON.parse(await readFile(join(histDir, "analysis_latest.json"), "utf8")),
    );
  } catch {
    process.stderr.write("error: no analysis ledger. Run `devlens analyze --explain` first.\n");
    process.exitCode = 1;
    return;
  }
  const withAi = report.insights.filter((i) => i.ai);
  if (withAi.length === 0) {
    process.stderr.write(
      "note: no AI suggestions in the latest analysis (run analyze --explain with GEMINI_API_KEY).\n",
    );
    process.exitCode = 1;
    return;
  }
  const out: string[] = [
    "## 🤖 DevLens AI remediation",
    "",
    `${withAi.length} insight(s) with grounded, paste-able fixes from \`devlens analyze --explain\`.`,
    "",
  ];
  for (const i of withAi) {
    out.push(
      `### \`${i.id}\` ${KIND_TAG[i.kind] ?? i.kind} — \`${i.ai!.path}:${i.line}\``,
      "",
      `**Why:** ${i.ai!.explanation}`,
      "",
      "**Fix — drop-in replacement:**",
      "",
      "```tsx",
      i.ai!.fix,
      "```",
      "",
    );
  }
  process.stdout.write(`${out.join("\n")}\n`);
}

async function main(argv: string[]): Promise<void> {
  const [cmd, ...rest] = argv;
  if (cmd === "run") {
    const si = rest.indexOf("--session");
    const sessionPath = si >= 0 ? rest[si + 1] : undefined;
    const url = rest.find((a) => /^https?:\/\//.test(a));
    if (!url && !sessionPath) {
      process.stderr.write("error: run needs a <url> or --session <path>.\n");
      process.exitCode = 1;
      return;
    }
    await runCommand(url, sessionPath);
    return;
  }
  if (cmd === "analyze") {
    const di = rest.indexOf("--dir");
    const dir = di >= 0 ? rest[di + 1] : rest.find((a) => !a.startsWith("--"));
    await analyzeCommand(dir ?? "./src", rest.includes("--explain"));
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
  if (cmd === "check") {
    await checkCommand();
    return;
  }
  if (cmd === "remediation") {
    await remediationCommand();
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
      "  devlens run <url> [--session <path>]        headless audit (+ interactive leak profile) → .devlens/history/\n" +
      "  devlens gate <file...>                      oxc perf lints; exits 1 on errors\n" +
      "  devlens assert <stats.json> --budget <KB>   initial-JS budget gate; exits 1 if over\n" +
      "  devlens analyze --dir <dir> [--explain]     project AST analysis (--explain: Gemini fixes, needs GEMINI_API_KEY)\n" +
      '  devlens trace [dep...]                      trace heavy deps from routes to their first "use client" boundary\n' +
      "  devlens check                               gate the latest ledgers against .devlensrc.json; exits 1 on breach\n" +
      "  devlens remediation                         render the latest --explain AI fixes as Markdown (PR body); exits 1 if none\n",
  );
}

main(process.argv.slice(2)).catch((err: unknown) => {
  process.stderr.write(`error: ${err instanceof Error ? err.message : String(err)}\n`);
  process.exitCode = 1;
});
