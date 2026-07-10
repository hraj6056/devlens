import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
import { parseColor } from "./color.mjs";

const COLOR_RE = /#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)|hsla?\([^)]*\)/g;

const SCRIPT_KIND = {
  ".tsx": ts.ScriptKind.TSX,
  ".ts": ts.ScriptKind.TS,
  ".jsx": ts.ScriptKind.JSX,
  ".js": ts.ScriptKind.JS,
};

function jsxAttrOf(node, sf) {
  let n = node.parent;
  while (n) {
    if (ts.isJsxAttribute(n)) return n.name.getText(sf);
    n = n.parent;
  }
  return null;
}

// Satori (next/og) renders JSX with inline styles only — Tailwind classes can't be used there,
// so its hardcoded colors are informational, not actionable.
function isSatoriFile(file, src) {
  return /opengraph-image|twitter-image|(^|\/)icon\.(tsx?|jsx?)$/.test(file) || /["']next\/og["']/.test(src);
}

function classify(attr, satori) {
  if (satori) return { ctx: "satori", actionable: false };
  // Icon colors on SVG attributes are legitimate — never token-replace them.
  if (attr === "fill" || attr === "stroke") return { ctx: "svg", actionable: false };
  if (attr === "style") return { ctx: "inline-style", actionable: true };
  if (attr === "className") return { ctx: "tw-arbitrary", actionable: true };
  if (attr) return { ctx: `jsx:${attr}`, actionable: true };
  return { ctx: "config", actionable: false };
}

// Lines suppressed by a `ds-lint-disable-next-line` comment on the preceding line.
function disabledLines(src) {
  const set = new Set();
  const lines = src.split("\n");
  for (let i = 0; i < lines.length; i++) {
    if (/ds-lint-disable-next-line/.test(lines[i])) set.add(i + 2); // 1-based next line
  }
  return set;
}

function scanScript(file, src) {
  const kind = SCRIPT_KIND[path.extname(file)] ?? ts.ScriptKind.TSX;
  const sf = ts.createSourceFile(file, src, ts.ScriptTarget.Latest, true, kind);
  const satori = isSatoriFile(file, src);
  const disabled = disabledLines(src);
  const out = [];

  const emit = (text, startPos, attr) => {
    for (const m of text.matchAll(COLOR_RE)) {
      if (!parseColor(m[0])) continue;
      const { line } = sf.getLineAndCharacterOfPosition(startPos);
      if (disabled.has(line + 1)) continue;
      out.push({ file, line: line + 1, color: m[0], ...classify(attr, satori) });
    }
  };

  const walk = (n) => {
    if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) {
      emit(n.text, n.getStart(sf), jsxAttrOf(n, sf));
    } else if (ts.isTemplateExpression(n)) {
      const attr = jsxAttrOf(n, sf);
      emit(n.head.text, n.head.getStart(sf), attr);
      for (const span of n.templateSpans) emit(span.literal.text, span.literal.getStart(sf), attr);
    }
    ts.forEachChild(n, walk);
  };
  walk(sf);
  return out;
}

function scanCss(file, src) {
  const out = [];
  const disabled = disabledLines(src);
  src.split("\n").forEach((line, i) => {
    if (/^\s*--[\w-]+:/.test(line)) return; // token definition, not usage
    if (disabled.has(i + 1)) return;
    for (const m of line.matchAll(COLOR_RE)) {
      if (parseColor(m[0])) out.push({ file, line: i + 1, color: m[0], ctx: "css", actionable: true });
    }
  });
  return out;
}

export function walkFiles(dir, ignore, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith(".")) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (!ignore.includes(e.name)) walkFiles(p, ignore, out);
    } else if (/\.(tsx?|jsx?|css)$/.test(e.name)) {
      out.push(p);
    }
  }
  return out;
}

/** Scan a repo dir for hardcoded color literals, classified by context. */
export function scanRepo(dir, ignore, tokenSourceAbs) {
  const findings = [];
  for (const file of walkFiles(path.resolve(dir), ignore)) {
    if (path.resolve(file) === tokenSourceAbs) continue;
    const src = fs.readFileSync(file, "utf8");
    const rel = path.relative(process.cwd(), file);
    try {
      findings.push(...(path.extname(file) === ".css" ? scanCss(rel, src) : scanScript(rel, src)));
    } catch {
      /* skip unparseable file */
    }
  }
  return findings;
}
