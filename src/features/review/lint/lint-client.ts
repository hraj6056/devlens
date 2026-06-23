"use client";

import * as Comlink from "comlink";
import type { LintApi } from "../worker/lint.worker";
import { toGeminiContext } from "@devlens/schema/lint-context";
import type { LintResponse } from "@devlens/schema/lint";
import type { ReviewFile } from "../types";

/**
 * Shared (lazy, single) lint worker for one-shot/batch calls — distinct from the
 * per-editor live worker in use-offline-lint. Used at review time to compile the
 * offline findings of *all* files into Gemini context. 2.x can pool these into one.
 */
let api: Comlink.Remote<LintApi> | null = null;
function getApi(): Comlink.Remote<LintApi> {
  if (!api) {
    const worker = new Worker(new URL("../worker/lint.worker.ts", import.meta.url));
    api = Comlink.wrap<LintApi>(worker);
  }
  return api;
}

export function lintFile(code: string, filename: string): Promise<LintResponse> {
  return getApi().lint({ code, filename });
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
