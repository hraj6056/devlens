import { contrastRatio } from "./color.mjs";

/**
 * WCAG contrast matrix for foreground text tokens over background surface tokens,
 * per theme. Flags pairs failing AA (normal text). Large-text/AAA reported for context.
 *
 * @returns { modes: { light: Pair[], dark: Pair[] }, failures: Pair[] }
 *   Pair = { mode, fg, bg, ratio, aa, aaLarge, aaa }
 */
export function contrastMatrix(byMode, cfg) {
  const modes = { light: [], dark: [] };
  const failures = [];

  for (const mode of ["light", "dark"]) {
    const tokens = byMode[mode];
    for (const fg of cfg.foregrounds) {
      for (const bg of cfg.backgrounds) {
        const fgRgb = tokens[fg];
        const bgRgb = tokens[bg];
        if (!fgRgb || !bgRgb) continue;
        const ratio = contrastRatio(fgRgb, bgRgb);
        const pair = {
          mode,
          fg,
          bg,
          ratio: Math.round(ratio * 100) / 100,
          aa: ratio >= cfg.aa,
          aaLarge: ratio >= cfg.aaLarge,
          aaa: ratio >= cfg.aaa,
        };
        modes[mode].push(pair);
        if (!pair.aa) failures.push(pair);
      }
    }
  }
  return { modes, failures };
}
