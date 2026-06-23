import { readdir, readFile } from "node:fs/promises";
import { join, relative } from "node:path";
import { parseSync } from "@oxc-parser/wasm";
import type { AnalysisInsight } from "@devlens/schema/analysis";

// ── minimal AST accessors ────────────────────────────────────────────────────
type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => !!v && typeof v === "object";
const get = (v: unknown, k: string): unknown => (isObj(v) ? v[k] : undefined);
const typeOf = (v: unknown): string | undefined =>
  typeof get(v, "type") === "string" ? (get(v, "type") as string) : undefined;
const startLine = (source: string, node: unknown): number => {
  const off = typeof get(node, "start") === "number" ? (get(node, "start") as number) : 0;
  let line = 1;
  for (let i = 0; i < off && i < source.length; i++) if (source.charCodeAt(i) === 10) line++;
  return line;
};

/**
 * Suppression directive — `// devlens-disable <rule> — <reason>` (or `-next-line`) on the
 * line at, or immediately above, an insight silences it. Standard lint-tool escape hatch:
 * an intentional, *documented* exemption (e.g. a nested loop over provably-bounded data)
 * shouldn't keep a `devlens check` gate red. The reason is required by convention, not parser.
 */
function isSuppressed(source: string, line: number, rule: string): boolean {
  const lines = source.split("\n");
  const re = new RegExp(`devlens-disable(?:-next-line)?\\s+${rule}\\b`);
  // `line` is 1-indexed; check the function's own line and the one above it.
  return [lines[line - 1], lines[line - 2]].some((l) => !!l && re.test(l));
}

/** Walk every node, invoking `fn`. */
function walk(node: unknown, fn: (n: Obj) => void) {
  if (!isObj(node)) return;
  fn(node);
  for (const k in node) {
    const c = node[k];
    if (Array.isArray(c)) c.forEach((x) => walk(x, fn));
    else if (isObj(c)) walk(c, fn);
  }
}

const HEAVY_LIBS = [
  "recharts",
  "@xyflow/react",
  "mermaid",
  "monaco-editor",
  "@monaco-editor/react",
  "chart.js",
  "three",
  "d3",
  "@codemirror/view",
  "@codemirror/state",
];
const LOOP_TYPES = new Set([
  "ForStatement",
  "ForInStatement",
  "ForOfStatement",
  "WhileStatement",
  "DoWhileStatement",
]);
const DOM_GLOBALS = new Set(["window", "document", "navigator", "localStorage"]);
const ROUTE_ENTRY = /(?:^|\/)(?:page|layout|template)\.tsx$/;

/** dynamic-import: heavy lib imported statically in a route entry file. */
function detectHeavyImports(
  program: unknown,
  source: string,
  file: string,
  push: (i: Omit<AnalysisInsight, "id">) => void,
) {
  if (!ROUTE_ENTRY.test(file)) return;
  walk(program, (n) => {
    if (typeOf(n) !== "ImportDeclaration") return;
    const src = get(n, "source");
    const value = typeof get(src, "value") === "string" ? (get(src, "value") as string) : "";
    if (HEAVY_LIBS.some((lib) => value === lib || value.startsWith(`${lib}/`))) {
      const start = typeof get(n, "start") === "number" ? (get(n, "start") as number) : 0;
      const end = typeof get(n, "end") === "number" ? (get(n, "end") as number) : start;
      push({
        kind: "dynamic-import",
        file,
        line: startLine(source, n),
        symbol: value,
        message: `Heavy library "${value}" is statically imported in a route entry — it ships in the route's initial bundle.`,
        action: `Lazy-load it so it loads after first paint.`,
        snippet: source.slice(start, end).slice(0, 240),
        boilerplate: `import dynamic from "next/dynamic";\nconst Heavy = dynamic(() => import("${value}"), { ssr: false });`,
      });
    }
  });
}

/** Deepest nesting of loops within a subtree (2 = a loop inside a loop = O(n²)+). */
function maxLoopNesting(node: unknown, depth: number): number {
  if (!isObj(node)) return depth;
  const here = LOOP_TYPES.has(typeOf(node) ?? "") ? depth + 1 : depth;
  let max = here;
  for (const k in node) {
    const c = node[k];
    const kids = Array.isArray(c) ? c : [c];
    for (const ch of kids) if (isObj(ch)) max = Math.max(max, maxLoopNesting(ch, here));
  }
  return max;
}

/** Copy-paste Comlink worker recipe for moving a pure function off the main thread. */
function workerBoilerplate(file: string, symbol: string): string {
  const base =
    file
      .split("/")
      .pop()
      ?.replace(/\.(tsx?|jsx?)$/, "") ?? "module";
  return [
    `// ${base}.worker.ts — companion worker`,
    `import * as Comlink from "comlink";`,
    `import { ${symbol} } from "./${base}";`,
    `Comlink.expose({ ${symbol} });`,
    ``,
    `// in your component / hook:`,
    `const worker = new Worker(new URL("./${base}.worker.ts", import.meta.url));`,
    `const api = Comlink.wrap<{ ${symbol}: typeof ${symbol} }>(worker);`,
    `const result = await api.${symbol}(input); // now off the main thread`,
  ].join("\n");
}

/** thread-offload: named pure function with NESTED loops + no DOM/JSX → Web Worker candidate. */
function detectThreadOffload(
  program: unknown,
  source: string,
  file: string,
  push: (i: Omit<AnalysisInsight, "id">) => void,
) {
  const consider = (name: string | undefined, body: unknown, node: unknown, line: number) => {
    if (!name || !isObj(body)) return;
    let domOrJsx = false;
    walk(body, (n) => {
      const t = typeOf(n);
      if (t === "JSXElement" || t === "JSXFragment") domOrJsx = true;
      if (t === "Identifier" && DOM_GLOBALS.has(String(get(n, "name")))) domOrJsx = true;
    });
    const nesting = maxLoopNesting(body, 0);
    if (nesting >= 2 && !domOrJsx && !isSuppressed(source, line, "thread-offload")) {
      const start = typeof get(node, "start") === "number" ? (get(node, "start") as number) : 0;
      const end = typeof get(node, "end") === "number" ? (get(node, "end") as number) : start;
      push({
        kind: "thread-offload",
        file,
        line,
        symbol: name,
        message: `"${name}" has nested loops (depth ${nesting}, ~O(n^${nesting})) with no DOM/JSX access — heavy compute that blocks the main thread.`,
        action: "Move this pure function to a Web Worker (e.g. via Comlink) so it runs off the main thread.",
        snippet: source.slice(start, end).slice(0, 240),
        boilerplate: workerBoilerplate(file, name),
      });
    }
  };
  walk(program, (n) => {
    const t = typeOf(n);
    if (t === "FunctionDeclaration") {
      consider(get(get(n, "id"), "name") as string | undefined, get(n, "body"), n, startLine(source, n));
    } else if (t === "VariableDeclarator") {
      const init = get(n, "init");
      const it = typeOf(init);
      if (it === "ArrowFunctionExpression" || it === "FunctionExpression") {
        consider(get(get(n, "id"), "name") as string | undefined, get(init, "body"), n, startLine(source, n));
      }
    }
  });
}

async function collectFiles(dir: string): Promise<string[]> {
  const out: string[] = [];
  const SKIP = new Set(["node_modules", ".next", ".git", "dist", "build", ".devlens", "coverage"]);
  async function walkDir(d: string) {
    let entries: import("node:fs").Dirent[];
    try {
      entries = await readdir(d, { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of entries) {
      if (e.name.startsWith(".") && e.name !== ".") continue;
      const full = join(d, e.name);
      if (e.isDirectory()) {
        if (!SKIP.has(e.name)) await walkDir(full);
      } else if (/\.(tsx?|jsx?)$/.test(e.name) && !/\.(test|spec)\./.test(e.name)) {
        out.push(full);
      }
    }
  }
  await walkDir(dir);
  return out;
}

export async function analyzeProject(
  rootDir: string,
): Promise<{ filesScanned: number; insights: AnalysisInsight[] }> {
  const files = await collectFiles(rootDir);
  const raw: Omit<AnalysisInsight, "id">[] = [];
  for (const file of files) {
    let source: string;
    try {
      source = await readFile(file, "utf8");
    } catch {
      continue;
    }
    const rel = relative(rootDir, file);
    let program: unknown;
    try {
      program = parseSync(source, { sourceFilename: file, sourceType: "module" }).program;
    } catch {
      continue;
    }
    detectHeavyImports(program, source, rel, (i) => raw.push(i));
    detectThreadOffload(program, source, rel, (i) => raw.push(i));
  }
  const insights: AnalysisInsight[] = raw.map((i, idx) => ({
    id: `XR-${String(idx + 1).padStart(2, "0")}`,
    ...i,
  }));
  return { filesScanned: files.length, insights };
}
