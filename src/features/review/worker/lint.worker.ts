/// <reference lib="webworker" />
// Offline AST lint worker — parses with oxc-parser (Rust→Wasm, web build) off the
// main thread, then runs the shared @devlens/lint rules. Exposed over Comlink.
//
// Real @oxc-parser/wasm@0.60 API: default export is wasm-bindgen async init;
// parseSync(source, opts) returns a ParseResult class — read `.program` once.
import * as Comlink from "comlink";
import init, { parseSync } from "@oxc-parser/wasm/web/oxc_parser_wasm.js";
import { runLintRules } from "@devlens/lint";
import { lintRequestSchema, type LintRequest, type LintResponse } from "@devlens/schema/lint";

const WASM_URL = new URL("@oxc-parser/wasm/web/oxc_parser_wasm_bg.wasm", import.meta.url);

let ready: Promise<unknown> | null = null;
function ensureReady() {
  ready ??= init(WASM_URL);
  return ready;
}

const api = {
  async lint(req: LintRequest): Promise<LintResponse> {
    const parsed = lintRequestSchema.safeParse(req);
    if (!parsed.success) {
      return {
        filename: "",
        findings: [],
        parseMs: 0,
        truncated: false,
        error: `Invalid lint request: ${parsed.error.message}`,
      };
    }
    const { code, filename } = parsed.data;
    const t0 = performance.now();
    try {
      await ensureReady();
      const result = parseSync(code, { sourceFilename: filename, sourceType: "module" });
      const { findings, truncated } = runLintRules(result.program, code);
      return { filename, findings, parseMs: +(performance.now() - t0).toFixed(2), truncated, error: null };
    } catch (err) {
      return {
        filename,
        findings: [],
        parseMs: +(performance.now() - t0).toFixed(2),
        truncated: false,
        error: err instanceof Error ? err.message : "AST parse failed.",
      };
    }
  },
};

export type LintApi = typeof api;
Comlink.expose(api);
