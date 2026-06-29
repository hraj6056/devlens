import { z } from "zod";
import type { FileHeat } from "./aggregate";

/** Gemini's per-file heat explanation — why it's hot + the concrete fix. */
export const heatExplainSchema = z.object({
  explanation: z.string(),
  fix: z.string(),
});
export type HeatExplain = z.infer<typeof heatExplainSchema>;

/** Build the prompt from a file's heat contributors (all source-mapped). */
export function buildHeatPrompt(f: FileHeat): string {
  const kb = (b: number) => `${Math.round(b / 1024)} KB`;
  const lines = f.contributors
    .map((c) => `- ${c.label}${c.line ? ` @ line ${c.line}` : ""}${c.bytes ? ` (${kb(c.bytes)})` : ""}`)
    .join("\n");
  return [
    "You are a senior frontend performance engineer. A DevLens heat map flagged this file as a",
    "performance hotspot, aggregating real source-mapped signals. Return STRICT JSON only.",
    "",
    `File: ${f.file}`,
    `Totals: ${kb(f.unusedBytes)} unused JS · ${kb(f.memoryBytes)} retained heap · ${kb(f.leakBytes)} session-leak · ${f.insightCount} insight(s)`,
    "Signals:",
    lines,
    "",
    "Return JSON with EXACTLY:",
    '- "explanation": 2-4 sentences — why this file is a hotspot and what dominates its heat. Concrete.',
    '- "fix": the highest-leverage change (lazy-load / code-split / worker-offload / free retained refs),',
    "   as a short paste-able snippet or precise step. Real, no placeholders.",
  ].join("\n");
}
