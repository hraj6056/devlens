import { MAX_FINDINGS, type LintFinding } from "@devlens/schema/lint";

/**
 * Parser-agnostic React performance lint rules. Operate on an oxc/ESTree `program`
 * object + source text → LintFinding[]. Shared by the /review web worker (oxc-wasm
 * web build) and @devlens/cli `gate` (oxc node build) — both parse, then call
 * runLintRules on the resulting program.
 */

// ── AST accessors (no `any`) ────────────────────────────────────────────────
type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => !!v && typeof v === "object";
const asStr = (v: unknown): string | undefined => (typeof v === "string" ? v : undefined);
const get = (v: unknown, k: string): unknown => (isObj(v) ? v[k] : undefined);
const typeOf = (v: unknown): string | undefined => asStr(get(v, "type"));
const numOf = (v: unknown, k: string): number => {
  const n = get(v, k);
  return typeof n === "number" ? n : 0;
};
/** JSX attribute / identifier name (JSXIdentifier `{name}` or bare string). */
const nameOf = (v: unknown): string | undefined => {
  const n = get(v, "name");
  return asStr(n) ?? asStr(get(n, "name"));
};

// ── source position ─────────────────────────────────────────────────────────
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
function locOf(source: string, node: unknown) {
  const start = numOf(node, "start");
  const end = numOf(node, "end");
  const s = offsetToPosition(source, start);
  const e = offsetToPosition(source, end);
  return { loc: { line: s.line, column: s.column, endLine: e.line, endColumn: e.column }, start, end };
}

const INDEX_NAMES = new Set(["index", "idx", "i"]);
const INLINE_LITERAL_TYPES = new Set([
  "ObjectExpression",
  "ArrayExpression",
  "ArrowFunctionExpression",
  "FunctionExpression",
]);
const HOOKS = new Set(["useEffect", "useMemo", "useCallback"]);

function jsxElementHasKey(el: unknown): boolean {
  const attrs = get(get(el, "openingElement"), "attributes");
  if (!Array.isArray(attrs)) return false;
  return attrs.some((a) => typeOf(a) === "JSXAttribute" && nameOf(a) === "key");
}

/** oxc preserves parens as ParenthesizedExpression — unwrap to the inner expr. */
function unwrapParens(node: unknown): unknown {
  let n = node;
  while (typeOf(n) === "ParenthesizedExpression") n = get(n, "expression");
  return n;
}

/** First JSXElement returned by a map callback body (expr body or block `return`). */
function returnedJsxElement(body: unknown): unknown {
  const b = unwrapParens(body);
  if (typeOf(b) === "JSXElement") return b;
  if (typeOf(b) === "BlockStatement") {
    const stmts = get(b, "body");
    if (Array.isArray(stmts)) {
      const ret = stmts.find((s) => typeOf(s) === "ReturnStatement");
      const arg = unwrapParens(get(ret, "argument"));
      if (typeOf(arg) === "JSXElement") return arg;
    }
  }
  return null;
}

function runRules(node: unknown, source: string, push: (f: LintFinding) => void) {
  const t = typeOf(node);

  if (t === "JSXAttribute") {
    const attrName = nameOf(node);
    const value = get(node, "value");
    const expr = get(value, "expression");
    const exprType = typeOf(expr);

    if (
      attrName === "key" &&
      typeOf(value) === "JSXExpressionContainer" &&
      exprType === "Identifier" &&
      INDEX_NAMES.has(String(asStr(get(expr, "name"))).toLowerCase())
    ) {
      const { loc, start, end } = locOf(source, node);
      push({
        ruleId: "index-as-key",
        severity: "warning",
        category: "correctness",
        message: `Array index "${asStr(get(expr, "name"))}" used as a React key — unstable across reorders/insertions.`,
        loc,
        snippet: source.slice(start, end).slice(0, 280),
        suggestion: "Use a stable unique id (e.g. item.id), not the iteration index.",
        docsUrl: "https://react.dev/learn/rendering-lists#keeping-list-items-in-order-with-key",
      });
    }

    if (
      attrName &&
      (attrName === "style" || /^on[A-Z]/.test(attrName)) &&
      typeOf(value) === "JSXExpressionContainer" &&
      exprType &&
      INLINE_LITERAL_TYPES.has(exprType)
    ) {
      const { loc, start, end } = locOf(source, node);
      const kind =
        exprType === "ObjectExpression" ? "object" : exprType === "ArrayExpression" ? "array" : "function";
      push({
        ruleId: "inline-prop-ref",
        severity: "warning",
        category: "render-perf",
        message: `Inline ${kind} in "${attrName}" — new reference every render; re-renders memoized children.`,
        loc,
        snippet: source.slice(start, end).slice(0, 280),
        suggestion: "Hoist the value out of render, or wrap handlers in useCallback / values in useMemo.",
      });
    }
  }

  if (t === "CallExpression") {
    const callee = get(node, "callee");
    const calleeName =
      typeOf(callee) === "MemberExpression"
        ? asStr(get(get(callee, "property"), "name"))
        : asStr(get(callee, "name"));

    if (calleeName === "map") {
      const args = get(node, "arguments");
      const cb = Array.isArray(args) ? args[0] : undefined;
      const cbType = typeOf(cb);
      if (cbType === "ArrowFunctionExpression" || cbType === "FunctionExpression") {
        const el = returnedJsxElement(get(cb, "body"));
        if (el && !jsxElementHasKey(el)) {
          const { loc, start, end } = locOf(source, el);
          push({
            ruleId: "missing-list-key",
            severity: "error",
            category: "correctness",
            message: "List element from .map() has no `key` — React can't track items across renders.",
            loc,
            snippet: source.slice(start, end).slice(0, 280),
            suggestion: "Add a stable `key` (e.g. key={item.id}) to the top-level element returned by map().",
            docsUrl: "https://react.dev/learn/rendering-lists",
          });
        }
      }
    }

    if (HOOKS.has(asStr(get(callee, "name")) ?? "")) {
      const args = get(node, "arguments");
      const deps = Array.isArray(args) ? args[1] : undefined;
      if (typeOf(deps) === "ArrayExpression") {
        const elements = get(deps, "elements");
        if (Array.isArray(elements)) {
          for (const el of elements) {
            const et = typeOf(el);
            if (et === "ObjectExpression" || et === "ArrayExpression") {
              const { loc, start, end } = locOf(source, el);
              push({
                ruleId: "hook-deps",
                severity: "error",
                category: "hooks",
                message: `Literal ${et === "ObjectExpression" ? "object" : "array"} in ${asStr(get(callee, "name"))} dependency array — new reference every render, so the hook re-runs every time.`,
                loc,
                snippet: source.slice(start, end).slice(0, 280),
                suggestion:
                  "Depend on primitive fields, or memoize the value with useMemo and depend on that.",
              });
            }
          }
        }
      }
    }
  }
}

/** Walk a parsed program, returning all rule findings (capped at MAX_FINDINGS). */
export function runLintRules(
  program: unknown,
  source: string,
): { findings: LintFinding[]; truncated: boolean } {
  const findings: LintFinding[] = [];
  let truncated = false;
  const push = (f: LintFinding) => {
    if (findings.length >= MAX_FINDINGS) {
      truncated = true;
      return;
    }
    findings.push(f);
  };
  const visit = (input: unknown) => {
    if (!isObj(input)) return;
    runRules(input, source, push);
    for (const k in input) {
      const c = input[k];
      if (Array.isArray(c)) c.forEach(visit);
      else if (isObj(c)) visit(c);
    }
  };
  visit(program);
  return { findings, truncated };
}
