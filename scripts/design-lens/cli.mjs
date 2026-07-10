#!/usr/bin/env node
// DevLens · Design System lens — Mode B (audit) P0.
// Usage: node scripts/design-lens/cli.mjs <repoDir> [tokensCssPath]
//
// Extracts design tokens, builds a WCAG contrast matrix, scans the repo for hardcoded
// colors (context-classified via the TypeScript AST), and suggests the nearest token.
// Exits non-zero when there are contrast failures or actionable token replacements
// (so it can gate CI and drive the fix → re-run iteration loop).

import fs from "node:fs";
import path from "node:path";
import { deltaE, parseColor } from "./color.mjs";
import { loadConfig } from "./config.mjs";
import { extractTokens, nearestToken } from "./tokens.mjs";
import { contrastMatrix } from "./contrast.mjs";
import { scanRepo } from "./scan.mjs";
import { render } from "./report.mjs";

const repoDir = process.argv[2] || ".";
const { config } = loadConfig(repoDir);

// Resolve token source (config, else discover a globals.css).
let tokenSource = process.argv[3] || path.join(repoDir, config.tokens.source);
if (!fs.existsSync(tokenSource)) {
  const hit = ["app/globals.css", "src/app/globals.css", "styles/globals.css"]
    .map((p) => path.join(repoDir, p))
    .find(fs.existsSync);
  if (!hit) {
    console.error(
      `No token source found (looked for ${config.tokens.source}). Set tokens.source in design-system.config.json.`,
    );
    process.exit(2);
  }
  tokenSource = hit;
}

const { list, byMode, names } = extractTokens(tokenSource);
const contrast = contrastMatrix(byMode, config.contrast);

const tokenSourceAbs = path.resolve(tokenSource);
const findings = scanRepo(repoDir, config.scan.ignore, tokenSourceAbs);

// Bucket findings by nearest-token distance + actionability.
const { exact, near } = config.thresholds;
const buckets = { replace: [], near: [], orphan: [], info: [] };
for (const f of findings) {
  const rgb = parseColor(f.color);
  f.near = rgb ? nearestToken(list, rgb, deltaE) : null;
  if (!f.actionable) buckets.info.push(f);
  else if (f.near && f.near.d <= exact) buckets.replace.push(f);
  else if (f.near && f.near.d <= near) buckets.near.push(f);
  else buckets.orphan.push(f);
}

console.log(
  render({
    tokenCount: names.length,
    fileCount: new Set(findings.map((f) => f.file)).size,
    findings,
    contrast,
    buckets,
    cfg: config,
  }),
);

const gateFails = contrast.failures.length + buckets.replace.length;
const verdict =
  gateFails === 0
    ? "\n\x1b[32m✓ gate: pass\x1b[0m — no contrast failures, no actionable token drift\n"
    : `\n\x1b[31m✗ gate: fail\x1b[0m — ${contrast.failures.length} contrast, ${buckets.replace.length} replace · ${buckets.near.length} near · ${buckets.orphan.length} orphan · ${buckets.info.length} info\n`;
console.log(verdict);
process.exit(gateFails === 0 ? 0 : 1);
