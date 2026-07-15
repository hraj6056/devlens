import fs from "node:fs";
import path from "node:path";

export const DEFAULTS = {
  tokens: { source: "app/globals.css", format: "tailwind-css" },
  scan: { dir: ".", ignore: ["node_modules", ".next", ".git", "dist", "build", "coverage"] },
  // Which token names act as foreground text vs background surfaces for the contrast matrix.
  contrast: {
    foregrounds: ["ink", "muted", "faint", "accent"],
    backgrounds: ["bg", "surface", "surface-2"],
    aa: 4.5,
    aaLarge: 3.0,
    aaa: 7.0,
    nonText: 3.0,
  },
  // ΔE buckets for color-drift.
  thresholds: { exact: 2.3, near: 12 },
  // Per-rule enforcement: error (fails gate) · warn · info · off. (spacing/raw/style land in P2.)
  severities: { color: "error", contrast: "error", spacing: "warn", raw: "warn", style: "off" },
};

function deepMerge(base, over) {
  if (Array.isArray(over)) return over;
  if (over && typeof over === "object") {
    const out = { ...base };
    for (const k of Object.keys(over)) out[k] = deepMerge(base?.[k], over[k]);
    return out;
  }
  return over === undefined ? base : over;
}

/** Load design-system.config.json from repoDir, merged over DEFAULTS. */
export function loadConfig(repoDir) {
  const file = path.join(repoDir, "design-system.config.json");
  let user = {};
  if (fs.existsSync(file)) {
    try {
      user = JSON.parse(fs.readFileSync(file, "utf8"));
    } catch (e) {
      throw new Error(`Invalid design-system.config.json: ${e.message}`);
    }
  }
  return { config: deepMerge(DEFAULTS, user), hasConfigFile: fs.existsSync(file) };
}
