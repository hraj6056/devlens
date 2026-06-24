import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { insightAiSchema, type AnalysisInsight } from "@devlens/schema/analysis";
import { GeminiError, generateStructured } from "./gemini";

/** Lines of real source to send around the flagged line, for grounded fixes. */
const WINDOW = 14;

async function readRegion(path: string, line: number): Promise<{ region: string; from: number } | null> {
  let src: string;
  try {
    src = await readFile(path, "utf8");
  } catch {
    return null;
  }
  const lines = src.split("\n");
  const from = Math.max(0, line - 1 - WINDOW);
  const to = Math.min(lines.length, line - 1 + WINDOW + 1);
  // Number the region so the model can anchor its fix to real line numbers.
  const region = lines
    .slice(from, to)
    .map((l, i) => `${from + i + 1}\t${l}`)
    .join("\n");
  return { region, from: from + 1 };
}

function buildPrompt(insight: AnalysisInsight, region: string): string {
  return [
    "You are a senior frontend performance engineer reviewing a real codebase.",
    "A static analyzer flagged the code below. Return STRICT JSON only.",
    "",
    `Issue type: ${insight.kind}`,
    `File: ${insight.file}`,
    `Flagged line: ${insight.line}${insight.symbol ? ` (symbol: ${insight.symbol})` : ""}`,
    `Analyzer note: ${insight.message}`,
    `Suggested direction: ${insight.action}`,
    "",
    "Real source (line-numbered):",
    "```tsx",
    region,
    "```",
    "",
    "Return JSON with EXACTLY these keys:",
    '- "explanation": 2-4 sentences. Why this specific code is a problem and what the fix does. Concrete, no fluff.',
    '- "fix": a single code block that is a DROP-IN REPLACEMENT for the flagged region — real, complete,',
    "   paste-able code (no line numbers, no ellipses, no placeholders). Keep imports/signatures intact so it",
    "   compiles in place. If the fix needs a new sibling file (e.g. a worker), include it after a clear comment.",
    `- "path": "${insight.file}"`,
  ].join("\n");
}

/**
 * Enrich insights with Gemini explanations + drop-in fixes grounded in the real source.
 * Sequential (free-tier friendly) and best-effort: an insight whose file can't be read or
 * whose AI call fails is returned unchanged, never aborting the batch.
 */
export async function explainInsights(
  insights: AnalysisInsight[],
  dir: string,
  apiKey: string,
  log: (msg: string) => void,
): Promise<AnalysisInsight[]> {
  const out: AnalysisInsight[] = [];
  for (const insight of insights) {
    const region = await readRegion(join(dir, insight.file), insight.line);
    if (!region) {
      log(`  ai: skipped ${insight.id} — could not read ${insight.file}`);
      out.push(insight);
      continue;
    }
    try {
      const ai = await generateStructured(buildPrompt(insight, region.region), insightAiSchema, apiKey);
      log(`  ai: explained ${insight.id} (${insight.file}:${insight.line})`);
      out.push({ ...insight, ai: { ...ai, path: insight.file } });
    } catch (err) {
      log(`  ai: skipped ${insight.id} — ${err instanceof GeminiError ? err.message : "error"}`);
      out.push(insight);
    }
  }
  return out;
}
