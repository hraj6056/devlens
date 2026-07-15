import fs from "node:fs";
import path from "node:path";
import type { AppliedFix, DriftFinding, Fix } from "../types";

/**
 * Compute the exact source replacement for an actionable, solid-color finding.
 * - Tailwind arbitrary (`bg-[#0e1014]`) → utility (`bg-card`)
 * - style objects / JSX style props / CSS → `var(--color-<token>)`
 */
export function computeFix(f: DriftFinding): Fix | null {
  if (!f.near) return null;
  const token = f.near.name;
  if (f.ctx === "tw-arbitrary") {
    return { oldText: `[${f.color}]`, newText: token, display: `…-[${f.color}] → …-${token}` };
  }
  // inline-style, jsx:<prop> (style objects), css
  const ref = `var(--color-${token})`;
  return { oldText: f.color, newText: ref, display: `${f.color} → ${ref}` };
}

/**
 * Apply fixes to source (dry-run by default). Replaces the first occurrence of each
 * fix's oldText on its line. Returns the before/after line for each applied fix.
 *
 * @public — codemod entry for the CLI / AI-fix apply path (P1b).
 */
export function applyFixes(
  repoDir: string,
  items: (DriftFinding & { fix: Fix })[],
  opts: { write?: boolean } = {},
): AppliedFix[] {
  const byFile = new Map<string, (DriftFinding & { fix: Fix })[]>();
  for (const it of items) {
    const arr = byFile.get(it.file) ?? [];
    arr.push(it);
    byFile.set(it.file, arr);
  }

  const applied: AppliedFix[] = [];
  for (const [file, fixes] of byFile) {
    const abs = path.join(repoDir, file);
    if (!fs.existsSync(abs)) continue;
    const lines = fs.readFileSync(abs, "utf8").split("\n");
    for (const it of fixes) {
      const idx = it.line - 1;
      const before = lines[idx];
      if (before == null || !before.includes(it.fix.oldText)) continue;
      const after = before.replace(it.fix.oldText, it.fix.newText);
      lines[idx] = after;
      applied.push({ file, line: it.line, before: before.trim(), after: after.trim() });
    }
    if (opts.write && applied.some((a) => a.file === file)) {
      fs.writeFileSync(abs, lines.join("\n"));
    }
  }
  return applied;
}
