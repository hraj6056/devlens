import { contrastRatio } from "./color";
import type { Pair, TokenModel } from "./tokens";

export type ContrastPair = {
  mode: "light" | "dark";
  fg: string;
  bg: string;
  ratio: number;
  aa: boolean;
  aaLarge: boolean;
  aaa: boolean;
};

export type ContrastConfig = { aa: number; aaLarge: number; aaa: number };

export function contrastMatrix(byMode: TokenModel["byMode"], pairs: Pair[], cfg: ContrastConfig) {
  const modes: { light: ContrastPair[]; dark: ContrastPair[] } = { light: [], dark: [] };
  const failures: ContrastPair[] = [];

  for (const mode of ["light", "dark"] as const) {
    const tokens = byMode[mode];
    for (const { fg, bg } of pairs) {
      const fgRgb = tokens[fg];
      const bgRgb = tokens[bg];
      if (!fgRgb || !bgRgb) continue;
      const ratio = contrastRatio(fgRgb, bgRgb);
      // Identical colors → the "base" isn't a real surface (e.g. muted-foreground == muted). Skip.
      if (ratio < 1.05) continue;
      const pair: ContrastPair = {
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
  return { modes, failures };
}
