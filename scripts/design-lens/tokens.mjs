import fs from "node:fs";
import { parseColor } from "./color.mjs";

/**
 * Extract color tokens from a Tailwind v4 stylesheet.
 * Resolves `--color-<name>: var(--<ref>)` (in @theme) against `--<ref>: <color>`
 * defined in :root (light) and .dark (dark).
 *
 * Returns { list: [{name, mode, raw, rgb}], byMode: {light:{name:rgb}, dark:{name:rgb}} }.
 */
export function extractTokens(cssPath) {
  const css = fs.readFileSync(cssPath, "utf8");

  const colorMap = {}; // token name -> css var ref
  for (const m of css.matchAll(/--color-([\w-]+):\s*var\(--([\w-]+)\)/g)) colorMap[m[1]] = m[2];

  const scopeVals = (scopeRe) => {
    const block = new RegExp(`${scopeRe}\\s*\\{([^}]*)\\}`).exec(css);
    const vals = {};
    if (block) {
      const re = /--([\w-]+):\s*(#[0-9a-fA-F]{3,8}|rgba?\([^)]+\)|hsla?\([^)]+\))/g;
      for (const m of block[1].matchAll(re)) vals[m[1]] = m[2];
    }
    return vals;
  };
  const rawByMode = { light: scopeVals(":root"), dark: scopeVals("\\.dark") };

  const list = [];
  const byMode = { light: {}, dark: {} };
  for (const [name, ref] of Object.entries(colorMap)) {
    for (const mode of ["light", "dark"]) {
      const raw = rawByMode[mode][ref];
      const rgb = raw && parseColor(raw);
      if (rgb) {
        list.push({ name, mode, raw, rgb });
        byMode[mode][name] = rgb;
      }
    }
  }
  return { list, byMode, names: [...new Set(list.map((t) => t.name))] };
}

/** Nearest token to an rgb by ΔE, across all modes. */
export function nearestToken(list, rgb, deltaE) {
  let best = null;
  for (const t of list) {
    const d = deltaE(rgb, t.rgb);
    if (!best || d < best.d) best = { ...t, d };
  }
  return best;
}
