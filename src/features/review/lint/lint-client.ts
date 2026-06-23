"use client";

import type { Remote } from "comlink";
import type { LintApi } from "../worker/lint.worker";
import { toGeminiContext } from "@devlens/schema/lint-context";
import type { LintResponse } from "@devlens/schema/lint";
import type { ReviewFile } from "../types";

/**
 * Shared (lazy, single) lint worker for one-shot/batch calls — distinct from the
 * per-editor live worker in use-offline-lint. Used at review time to compile the
 * offline findings of *all* files into Gemini context. 2.x can pool these into one.
 */
let api: Remote<LintApi> | null = null;
async function getApi(): Promise<Remote<LintApi>> {
  if (!api) {
    // Lazy: keep comlink out of the /review entry — load it only when linting runs.
    const Comlink = await import("comlink");
    const worker = new Worker(new URL("../worker/lint.worker.ts", import.meta.url));
    api = Comlink.wrap<LintApi>(worker);
  }
  return api;
}

export async function lintFile(code: string, filename: string): Promise<LintResponse> {
  return (await getApi()).lint({ code, filename });
}

/** Lint every file and build the per-file Gemini context block (empty string if clean). */
export async function buildLintContext(files: ReviewFile[]): Promise<string> {
  const blocks = await Promise.all(
    files.map(async (f) => {
      if (!f.code.trim()) return null;
      const res = await lintFile(f.code, f.name);
      if (res.error || res.findings.length === 0) return null;
      return `FILE ${f.name}:\n${toGeminiContext(res.findings)}`;
    }),
  );
  return blocks.filter(Boolean).join("\n\n");
}
