// Client Boundary Trace — "why is this heavy dep in my bundle?"
// Static import-graph walk (oxc): from each route entry, find the shortest chain to a
// heavy dependency and the first "use client" boundary that pulls it into the client.
// Type-erasure aware (skips `import type` / inline `type` specifiers) and distinguishes
// dynamic `import()` (separate chunk) from static (entry) imports.
import { existsSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import { dirname, join, relative, resolve as resolvePath } from "node:path";
import { parseSync } from "@oxc-parser/wasm";

const EXTS = [".ts", ".tsx", ".js", ".jsx", ".mts", ".cts"];
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object";
const get = (v: unknown, k: string): unknown => (isObj(v) ? v[k] : undefined);
const typeOf = (v: unknown): string | undefined =>
  typeof get(v, "type") === "string" ? (get(v, "type") as string) : undefined;

function walk(node: unknown, fn: (n: Record<string, unknown>) => void) {
  if (!isObj(node)) return;
  fn(node);
  for (const k in node) {
    const c = node[k];
    if (Array.isArray(c)) c.forEach((x) => walk(x, fn));
    else if (isObj(c)) walk(c, fn);
  }
}

type ModuleInfo = { isClient: boolean; staticImports: string[]; dynamicImports: string[] };

/** Parse a module → runtime (non-type) static imports, dynamic imports, "use client". */
function parseModule(file: string, source: string): ModuleInfo {
  let program: unknown;
  try {
    program = parseSync(source, { sourceFilename: file, sourceType: "module" }).program;
  } catch {
    return { isClient: false, staticImports: [], dynamicImports: [] };
  }
  const body = (get(program, "body") as unknown[]) ?? [];

  let isClient = false;
  for (const stmt of body) {
    if (typeOf(stmt) !== "ExpressionStatement") break; // directive prologue only
    const directive = get(stmt, "directive") ?? get(get(stmt, "expression"), "value");
    if (directive === "use client") {
      isClient = true;
      break;
    }
  }

  const staticImports: string[] = [];
  const dynamicImports: string[] = [];
  walk(program, (n) => {
    if (typeOf(n) === "ImportExpression") {
      const s = get(get(n, "source"), "value");
      if (typeof s === "string") dynamicImports.push(s);
    }
  });
  for (const stmt of body) {
    const t = typeOf(stmt);
    if (t === "ImportDeclaration") {
      if (get(stmt, "importKind") === "type") continue; // `import type …` — erased
      const specs = (get(stmt, "specifiers") as unknown[]) ?? [];
      // side-effect import (no specifiers) loads the module; otherwise need ≥1 value specifier
      const hasValue = specs.length === 0 || specs.some((sp) => get(sp, "importKind") !== "type");
      if (!hasValue) continue;
      const s = get(get(stmt, "source"), "value");
      if (typeof s === "string") staticImports.push(s);
    } else if (t === "ExportNamedDeclaration" || t === "ExportAllDeclaration") {
      if (get(stmt, "exportKind") === "type") continue;
      const s = get(get(stmt, "source"), "value");
      if (typeof s === "string") staticImports.push(s);
    }
  }
  return { isClient, staticImports, dynamicImports };
}

/** Resolve a local/workspace specifier to a file. Bare deps → null (terminal targets). */
function resolveLocal(spec: string, fromFile: string, root: string): string | null {
  let base: string;
  if (spec.startsWith("@devlens/")) {
    const [pkg, ...sub] = spec.slice("@devlens/".length).split("/");
    base = join(root, "packages", pkg, "src", sub.join("/") || "index");
  } else if (spec.startsWith("@/")) base = join(root, spec.slice(2));
  else if (spec.startsWith(".")) base = resolvePath(dirname(fromFile), spec);
  else return null;
  for (const e of EXTS) if (existsSync(base + e)) return base + e;
  for (const e of EXTS) {
    const idx = join(base, "index" + e);
    if (existsSync(idx)) return idx;
  }
  return existsSync(base) ? base : null;
}

const matchesTarget = (spec: string, targets: string[]) =>
  targets.find((t) => spec === t || spec.startsWith(`${t}/`));

export type BoundaryTrace = {
  route: string;
  dep: string;
  chain: string[];
  firstClientBoundary: string | null;
  /** true → reached only via a dynamic import() (separate chunk, not the entry bundle). */
  lazy: boolean;
};

async function loadModule(file: string, cache: Map<string, ModuleInfo>): Promise<ModuleInfo> {
  const hit = cache.get(file);
  if (hit) return hit;
  let src = "";
  try {
    src = await readFile(file, "utf8");
  } catch {
    /* unreadable */
  }
  const info = parseModule(file, src);
  cache.set(file, info);
  return info;
}

/** BFS shortest static chain from one entry to any target dep; marks the first client boundary. */
async function traceFrom(
  entry: string,
  targets: string[],
  root: string,
  cache: Map<string, ModuleInfo>,
): Promise<BoundaryTrace | null> {
  const seen = new Set<string>();
  const queue: { file: string; chain: string[]; client: string | null }[] = [
    { file: entry, chain: [relative(root, entry)], client: null },
  ];
  let lazyHit: BoundaryTrace | null = null;
  while (queue.length) {
    const { file, chain, client } = queue.shift()!;
    if (seen.has(file)) continue;
    seen.add(file);
    const info = await loadModule(file, cache);
    const firstClient = client ?? (info.isClient ? relative(root, file) : null);

    const staticHit = matchesTarget(info.staticImports.join("\n"), targets)
      ? info.staticImports.find((s) => matchesTarget(s, targets))
      : undefined;
    if (staticHit) {
      return {
        route: chain[0],
        dep: staticHit,
        chain: [...chain, staticHit],
        firstClientBoundary: firstClient,
        lazy: false,
      };
    }
    // record a lazy reach (separate chunk) as a fallback if no static path exists
    if (!lazyHit) {
      const dynHit = info.dynamicImports.map((s) => matchesTarget(s, targets)).find(Boolean);
      if (dynHit)
        lazyHit = {
          route: chain[0],
          dep: dynHit,
          chain: [...chain, `import(${dynHit})`],
          firstClientBoundary: firstClient,
          lazy: true,
        };
    }
    for (const spec of info.staticImports) {
      const resolved = resolveLocal(spec, file, root);
      if (resolved && !seen.has(resolved)) {
        queue.push({ file: resolved, chain: [...chain, relative(root, resolved)], client: firstClient });
      }
    }
  }
  return lazyHit;
}

async function listRoutes(appDir: string): Promise<string[]> {
  const out: string[] = [];
  async function rec(dir: string) {
    let ents;
    try {
      ents = await readdir(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of ents) {
      const p = join(dir, e.name);
      if (e.isDirectory()) {
        if (e.name !== "api") await rec(p);
      } else if (/^(page|layout)\.(tsx|ts|jsx|js)$/.test(e.name)) out.push(p);
    }
  }
  await rec(appDir);
  return out;
}

/** Heavy client deps worth tracing by default. */
export const DEFAULT_TARGETS = [
  "zod",
  "@base-ui/react",
  "recharts",
  "mermaid",
  "@xyflow/react",
  "comlink",
  "@codemirror/view",
  "@codemirror/state",
];

export async function traceClientBoundaries(
  root: string,
  targets: string[] = DEFAULT_TARGETS,
): Promise<BoundaryTrace[]> {
  const routes = await listRoutes(join(root, "app"));
  const cache = new Map<string, ModuleInfo>();
  const results: BoundaryTrace[] = [];
  for (const route of routes) {
    for (const dep of targets) {
      const trace = await traceFrom(route, [dep], root, cache);
      if (trace) results.push(trace);
    }
  }
  return results;
}
