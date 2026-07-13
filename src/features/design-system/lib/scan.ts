import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
import { parseColor } from "./color";

export type Finding = { file: string; line: number; color: string; ctx: string; actionable: boolean };

const COLOR_RE = /#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)|hsla?\([^)]*\)/g;
const SCRIPT_KIND: Record<string, ts.ScriptKind> = {
  ".tsx": ts.ScriptKind.TSX,
  ".ts": ts.ScriptKind.TS,
  ".jsx": ts.ScriptKind.JSX,
  ".js": ts.ScriptKind.JS,
};

function jsxAttrOf(node: ts.Node, sf: ts.SourceFile): string | null {
  let n: ts.Node | undefined = node.parent;
  while (n) {
    if (ts.isJsxAttribute(n)) return n.name.getText(sf);
    n = n.parent;
  }
  return null;
}

function isSatoriFile(file: string, src: string): boolean {
  return /opengraph-image|twitter-image|(^|\/)icon\.(tsx?|jsx?)$/.test(file) || /["']next\/og["']/.test(src);
}

function classify(attr: string | null, satori: boolean): { ctx: string; actionable: boolean } {
  if (satori) return { ctx: "satori", actionable: false };
  if (attr === "fill" || attr === "stroke") return { ctx: "svg", actionable: false };
  if (attr === "style") return { ctx: "inline-style", actionable: true };
  if (attr === "className") return { ctx: "tw-arbitrary", actionable: true };
  if (attr) return { ctx: `jsx:${attr}`, actionable: true };
  return { ctx: "config", actionable: false };
}

function disabledLines(src: string): Set<number> {
  const set = new Set<number>();
  const lines = src.split("\n");
  for (let i = 0; i < lines.length; i++) if (/ds-lint-disable-next-line/.test(lines[i])) set.add(i + 2);
  return set;
}

function scanScript(file: string, src: string): Finding[] {
  const kind = SCRIPT_KIND[path.extname(file)] ?? ts.ScriptKind.TSX;
  const sf = ts.createSourceFile(file, src, ts.ScriptTarget.Latest, true, kind);
  const satori = isSatoriFile(file, src);
  const disabled = disabledLines(src);
  const out: Finding[] = [];

  const emit = (text: string, startPos: number, attr: string | null) => {
    for (const m of text.matchAll(COLOR_RE)) {
      if (!parseColor(m[0])) continue;
      const { line } = sf.getLineAndCharacterOfPosition(startPos);
      if (disabled.has(line + 1)) continue;
      out.push({ file, line: line + 1, color: m[0], ...classify(attr, satori) });
    }
  };

  const walk = (n: ts.Node) => {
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

function scanCss(file: string, src: string): Finding[] {
  const out: Finding[] = [];
  const disabled = disabledLines(src);
  src.split("\n").forEach((line, i) => {
    if (/^\s*--[\w-]+:/.test(line)) return;
    if (disabled.has(i + 1)) return;
    for (const m of line.matchAll(COLOR_RE)) {
      if (parseColor(m[0])) out.push({ file, line: i + 1, color: m[0], ctx: "css", actionable: true });
    }
  });
  return out;
}

function walkFiles(dir: string, ignore: string[], out: string[] = []): string[] {
  if (!fs.existsSync(dir)) return out;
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

/** Scan the given roots (relative to repoDir) for context-classified color literals. */
export function scanRepo(
  repoDir: string,
  roots: string[],
  ignore: string[],
  tokenSourceAbs: string,
): Finding[] {
  const findings: Finding[] = [];
  for (const root of roots) {
    for (const file of walkFiles(path.join(repoDir, root), ignore)) {
      if (path.resolve(file) === tokenSourceAbs) continue;
      const rel = path.relative(repoDir, file);
      try {
        const src = fs.readFileSync(file, "utf8");
        findings.push(...(path.extname(file) === ".css" ? scanCss(rel, src) : scanScript(rel, src)));
      } catch {
        /* skip unreadable/unparseable */
      }
    }
  }
  return findings;
}
