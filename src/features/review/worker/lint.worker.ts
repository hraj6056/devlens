/// <reference lib="webworker" />
// Offline AST lint worker — runs oxc-parser (Rust→Wasm) off the main thread,
// exposed over Comlink as a typed RPC surface.
//
// Real @oxc-parser/wasm@0.60 API (validated, not assumed):
//   - web build is a deep import (package has no exports map)
//   - default export is wasm-bindgen async init: __wbg_init(wasmUrl)
//   - parseSync(source, options) — SOURCE FIRST; returns a ParseResult CLASS instance
//     (a wasm pointer), whose `.program` getter deserializes the AST. Read it ONCE.
import * as Comlink from "comlink";
import init, { parseSync } from "@oxc-parser/wasm/web/oxc_parser_wasm.js";
import {
  MAX_FINDINGS,
  lintRequestSchema,
  type LintFinding,
  type LintRequest,
  type LintResponse,
} from "../lint/schema";

// Bundler (Turbopack) emits the .wasm as an asset; resolve its URL for the fetch-based init.
const WASM_URL = new URL("@oxc-parser/wasm/web/oxc_parser_wasm_bg.wasm", import.meta.url);

let ready: Promise<unknown> | null = null;
function ensureReady() {
  ready ??= init(WASM_URL);
  return ready;
}

/** byte offset → 1-based line, 0-based column. */
function offsetToPosition(source: string, offset: number) {
  let line = 1;
  let lineStart = 0;
  for (let i = 0; i < offset && i < source.length; i++) {
    if (source.charCodeAt(i) === 10 /* \n */) {
      line++;
      lineStart = i + 1;
    }
  }
  return { line, column: offset - lineStart };
}

function spanToLoc(source: string, start: number, end: number) {
  const s = offsetToPosition(source, start);
  const e = offsetToPosition(source, end);
  return { line: s.line, column: s.column, endLine: e.line, endColumn: e.column };
}

const INDEX_NAMES = new Set(["index", "idx", "i"]);

/** Loose view of the oxc/ESTree nodes this rule touches — avoids `any` while walking. */
interface AstNode {
  type?: string;
  name?: { name?: string };
  value?: { type?: string; expression?: { type?: string; name?: string } };
  start?: number;
  end?: number;
  [key: string]: unknown;
}

/** Spiked rule: key={index}. Pure walk over the plain `.program` object. */
function lintIndexAsKey(program: unknown, source: string, push: (f: LintFinding) => void) {
  const visit = (input: unknown) => {
    if (!input || typeof input !== "object") return;
    const node = input as AstNode;
    if (
      node.type === "JSXAttribute" &&
      node.name?.name === "key" &&
      node.value?.type === "JSXExpressionContainer" &&
      node.value.expression?.type === "Identifier" &&
      node.value.expression.name &&
      INDEX_NAMES.has(node.value.expression.name.toLowerCase())
    ) {
      const start = node.start ?? 0;
      const end = node.end ?? start;
      push({
        ruleId: "index-as-key",
        severity: "warning",
        category: "correctness",
        message: `Array index "${node.value.expression.name}" used as a React key — unstable across reorders/insertions.`,
        loc: spanToLoc(source, start, end),
        snippet: source.slice(start, end).slice(0, 280),
        suggestion: "Use a stable unique id (e.g. item.id), not the iteration index.",
        docsUrl: "https://react.dev/learn/rendering-lists#keeping-list-items-in-order-with-key",
      });
    }
    for (const k in node) {
      const c = node[k];
      if (Array.isArray(c)) c.forEach(visit);
      else if (c && typeof c === "object") visit(c);
    }
  };
  visit(program);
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
      // sourceFilename drives TS/JSX detection (.tsx/.jsx/.ts).
      const result = parseSync(code, { sourceFilename: filename, sourceType: "module" });
      const program = result.program; // read ONCE — getter deserializes from wasm.

      const findings: LintFinding[] = [];
      let truncated = false;
      const push = (f: LintFinding) => {
        if (findings.length >= MAX_FINDINGS) {
          truncated = true;
          return;
        }
        findings.push(f);
      };
      lintIndexAsKey(program, code, push); // + future rules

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
