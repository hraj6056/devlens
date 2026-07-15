import "server-only";
import fs from "node:fs";
import path from "node:path";
import { parseColor, hasAlpha } from "./lib/color";
import { extractTokens, derivePairs, nearestToken } from "./lib/tokens";
import { contrastMatrix } from "./lib/contrast";
import { scanRepo } from "./lib/scan";
import { computeFix } from "./lib/fix";
import type { DesignSystemReport, DriftFinding } from "./types";

const IGNORE = ["node_modules", ".next", ".git", "dist", "build", "coverage"];
const SCAN_ROOTS = ["app", "src"];
const THRESHOLDS = { exact: 2.3, near: 12 };
const CONTRAST = { aa: 4.5, aaLarge: 3.0, aaa: 7.0 };

function findTokenSource(repoDir: string, override?: string): string | null {
  const candidates = [override, "app/globals.css", "src/app/globals.css", "styles/globals.css"].filter(
    Boolean,
  ) as string[];
  for (const c of candidates) {
    const p = path.isAbsolute(c) ? c : path.join(repoDir, c);
    if (fs.existsSync(p)) return p;
  }
  return null;
}

const EMPTY: DesignSystemReport = {
  ok: false,
  tokenSourceRel: "",
  tokenCount: 0,
  tokens: [],
  roles: { foregrounds: [], backgrounds: [] },
  contrast: { failures: [], modes: { light: [], dark: [] } },
  drift: { replace: [], near: [], orphan: [], info: [], translucent: [] },
  gate: { pass: false, contrastErrors: 0, colorErrors: 0 },
  scannedFiles: 0,
};

/** Run the Design System lens (Mode B, audit) against a repo. Server-only. */
export function analyzeDesignSystem(repoDir: string, tokenSourceOverride?: string): DesignSystemReport {
  // On a hosted serverless deploy there's no source tree at process.cwd() — a static scan
  // would read traced/bundled files and report noise. Surface a clear note instead.
  if (process.env.VERCEL) return { ...EMPTY, hosted: true };
  try {
    const tokenSource = findTokenSource(repoDir, tokenSourceOverride);
    if (!tokenSource) {
      return {
        ...EMPTY,
        error: "No token source found (looked for app/globals.css). Configure one to run the lens.",
      };
    }

    const { list, byMode, names } = extractTokens(tokenSource);
    if (names.length === 0) {
      return {
        ...EMPTY,
        tokenSourceRel: path.relative(repoDir, tokenSource),
        error: "No color tokens found in the stylesheet.",
      };
    }

    const pairs = derivePairs(names);
    const roles = {
      foregrounds: [...new Set(pairs.map((p) => p.fg))],
      backgrounds: [...new Set(pairs.map((p) => p.bg))],
    };
    const contrast = contrastMatrix(byMode, pairs, CONTRAST);

    const tokenSourceAbs = path.resolve(tokenSource);
    const findings = scanRepo(repoDir, SCAN_ROOTS, IGNORE, tokenSourceAbs);

    const drift = {
      replace: [],
      near: [],
      orphan: [],
      info: [],
      translucent: [],
    } as DesignSystemReport["drift"];
    for (const f of findings) {
      const rgb = parseColor(f.color);
      const near = rgb ? nearestToken(list, rgb) : null;
      const df: DriftFinding = { ...f, near: near ? { name: near.name, mode: near.mode, d: near.d } : null };
      if (!df.actionable) {
        drift.info.push(df);
      } else if (df.near && df.near.d <= THRESHOLDS.exact) {
        // Alpha match is unreliable (alpha is dropped) — flag translucent for manual review.
        if (hasAlpha(df.color)) {
          df.translucent = true;
          drift.translucent.push(df);
        } else {
          df.fix = computeFix(df);
          drift.replace.push(df);
        }
      } else if (df.near && df.near.d <= THRESHOLDS.near) {
        drift.near.push(df);
      } else {
        drift.orphan.push(df);
      }
    }

    const contrastErrors = contrast.failures.length;
    const colorErrors = drift.replace.length;
    return {
      ok: true,
      tokenSourceRel: path.relative(repoDir, tokenSource),
      tokenCount: names.length,
      tokens: names,
      roles,
      contrast,
      drift,
      gate: { pass: contrastErrors + colorErrors === 0, contrastErrors, colorErrors },
      scannedFiles: new Set(findings.map((f) => f.file)).size,
    };
  } catch (e) {
    return { ...EMPTY, error: e instanceof Error ? e.message : String(e) };
  }
}
