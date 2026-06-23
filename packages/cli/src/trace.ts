// Client Boundary Trace — "why is this heavy dep in my bundle?"
// Static import-graph walk (oxc): from each route entry, find the shortest chain to a
// heavy dependency and the first "use client" boundary that pulls it into the client.
// Type-erasure aware (skips `import type` / inline `type` specifiers), distinguishes
// dynamic `import()` (separate chunk) from static (entry) imports, and models
// tree-shaking: importing named bindings from a `sideEffects: false` package follows
// only the re-export branch that provides those names (so a barrel `export *` doesn't
// drag unrelated modules into the trace).
import { existsSync, readFileSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import { dirname, join, relative, resolve as resolvePath } from "node:path";
import { parseSync } from "@oxc-parser/wasm";

const EXTS = [".ts", ".tsx", ".js", ".jsx", ".mts", ".cts"];
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object";
const get = (v: unknown, k: string): unknown => (isObj(v) ? v[k] : undefined);
const typeOf = (v: unknown): string | undefined =>
  typeof get(v, "type") === "string" ? (get(v, "type") as string) : undefined;
const strVal = (v: unknown): string | undefined =>
  typeof get(v, "value") === "string" ? (get(v, "value") as string) : undefined;

function walk(node: unknown, fn: (n: Record<string, unknown>) => void) {
  if (!isObj(node)) return;
  fn(node);
  for (const k in node) {
    const c = node[k];
    if (Array.isArray(c)) c.forEach((x) => walk(x, fn));
    else if (isObj(c)) walk(c, fn);
  }
}

/** names === null → namespace/default/side-effect import (needs the whole module). */
type Ref = { spec: string; names: string[] | null };
type ModuleInfo = {
  isClient: boolean;
  valueImports: Ref[];
  reexports: Ref[];
  localExports: Set<string>;
  dynamicImports: string[];
};

function parseModule(file: string, source: string): ModuleInfo {
  const empty: ModuleInfo = {
    isClient: false,
    valueImports: [],
    reexports: [],
    localExports: new Set(),
    dynamicImports: [],
  };
  let program: unknown;
  try {
    program = parseSync(source, { sourceFilename: file, sourceType: "module" }).program;
  } catch {
    return empty;
  }
  const body = (get(program, "body") as unknown[]) ?? [];

  let isClient = false;
  for (const stmt of body) {
    if (typeOf(stmt) !== "ExpressionStatement") break;
    if ((get(stmt, "directive") ?? strVal(get(stmt, "expression"))) === "use client") {
      isClient = true;
      break;
    }
  }

  const valueImports: Ref[] = [];
  const reexports: Ref[] = [];
  const localExports = new Set<string>();
  const dynamicImports: string[] = [];

  walk(program, (n) => {
    if (typeOf(n) === "ImportExpression") {
      const s = strVal(get(n, "source"));
      if (s) dynamicImports.push(s);
    }
  });

  for (const stmt of body) {
    const t = typeOf(stmt);
    if (t === "ImportDeclaration") {
      if (get(stmt, "importKind") === "type") continue;
      const spec = strVal(get(stmt, "source"));
      if (!spec) continue;
      const specs = (get(stmt, "specifiers") as unknown[]) ?? [];
      if (specs.length === 0) {
        valueImports.push({ spec, names: null }); // side-effect import
        continue;
      }
      let whole = false;
      const names: string[] = [];
      for (const sp of specs) {
        const k = typeOf(sp);
        if (k === "ImportDefaultSpecifier" || k === "ImportNamespaceSpecifier") whole = true;
        else if (k === "ImportSpecifier" && get(sp, "importKind") !== "type") {
          const name =
            (get(get(sp, "imported"), "name") as string) ?? (get(get(sp, "local"), "name") as string);
          if (name) names.push(name);
        }
      }
      if (whole) valueImports.push({ spec, names: null });
      else if (names.length) valueImports.push({ spec, names });
    } else if (t === "ExportAllDeclaration") {
      if (get(stmt, "exportKind") === "type") continue;
      const spec = strVal(get(stmt, "source"));
      if (spec) reexports.push({ spec, names: null }); // export * from
    } else if (t === "ExportNamedDeclaration") {
      if (get(stmt, "exportKind") === "type") continue;
      const spec = strVal(get(stmt, "source"));
      const specs = (get(stmt, "specifiers") as unknown[]) ?? [];
      const names = specs
        .filter((sp) => get(sp, "exportKind") !== "type")
        .map((sp) => get(get(sp, "local"), "name") as string)
        .filter(Boolean);
      if (spec) {
        if (names.length) reexports.push({ spec, names }); // export { a } from
      } else {
        // local export: `export const/function X`, or `export { a }`
        for (const sp of specs) {
          const n = get(get(sp, "exported"), "name") as string;
          if (n) localExports.add(n);
        }
        const decl = get(stmt, "declaration");
        if (decl) {
          const id = get(decl, "id");
          if (id) localExports.add(get(id, "name") as string);
          for (const d of (get(decl, "declarations") as unknown[]) ?? []) {
            const dn = get(get(d, "id"), "name");
            if (typeof dn === "string") localExports.add(dn);
          }
        }
      }
    } else if (t === "ExportDefaultDeclaration") {
      localExports.add("default");
    }
  }
  return { isClient, valueImports, reexports, localExports, dynamicImports };
}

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

/** sideEffects:false → the bundler tree-shakes unused exports; we follow names precisely. */
const sideEffectsCache = new Map<string, boolean>();
function isSideEffectFree(file: string, root: string): boolean {
  // @devlens packages live under packages/<pkg>; app code lives elsewhere (has CSS side effects).
  const m = file.match(/(.*\/packages\/[^/]+)\//);
  const pkgDir = m ? m[1] : root;
  const hit = sideEffectsCache.get(pkgDir);
  if (hit !== undefined) return hit;
  let free = false;
  try {
    free = JSON.parse(readFileSync(join(pkgDir, "package.json"), "utf8")).sideEffects === false;
  } catch {
    /* none */
  }
  sideEffectsCache.set(pkgDir, free);
  return free;
}

const matchesTarget = (spec: string, targets: string[]) =>
  targets.find((t) => spec === t || spec.startsWith(`${t}/`));

export type BoundaryTrace = {
  route: string;
  dep: string;
  chain: string[];
  firstClientBoundary: string | null;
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

/** Which child modules to follow from `info` when the importer wanted `wanted` names. */
async function nextEdges(
  file: string,
  info: ModuleInfo,
  wanted: string[] | null,
  root: string,
  cache: Map<string, ModuleInfo>,
): Promise<{ spec: string; resolved: string; names: string[] | null }[]> {
  const edges: { spec: string; resolved: string; names: string[] | null }[] = [];
  // Value imports always execute on module-eval → follow all (conservative).
  for (const imp of info.valueImports) {
    const resolved = resolveLocal(imp.spec, file, root);
    if (resolved) edges.push({ spec: imp.spec, resolved, names: imp.names });
  }
  // Re-exports: if this module is tree-shakeable and the importer wanted specific
  // names, follow only the branches that provide those names.
  const treeShake = wanted !== null && isSideEffectFree(file, root);
  for (const re of info.reexports) {
    const resolved = resolveLocal(re.spec, file, root);
    if (!resolved) continue;
    if (!treeShake) {
      edges.push({ spec: re.spec, resolved, names: re.names });
      continue;
    }
    if (re.names === null) {
      // export * — follow only if the source provides a wanted name
      const provided: string[] = [];
      for (const w of wanted) if (await providesName(resolved, w, root, cache)) provided.push(w);
      if (provided.length) edges.push({ spec: re.spec, resolved, names: provided });
    } else {
      const overlap = re.names.filter((n) => wanted.includes(n));
      if (overlap.length) edges.push({ spec: re.spec, resolved, names: overlap });
    }
  }
  return edges;
}

const providesCache = new Map<string, boolean>();
/** Does `file` export `name` (locally or transitively via re-exports)? */
async function providesName(
  file: string,
  name: string,
  root: string,
  cache: Map<string, ModuleInfo>,
  seen = new Set<string>(),
): Promise<boolean> {
  const key = `${file}::${name}`;
  const hit = providesCache.get(key);
  if (hit !== undefined) return hit;
  if (seen.has(file)) return false;
  seen.add(file);
  const info = await loadModule(file, cache);
  let result = info.localExports.has(name);
  if (!result) {
    for (const re of info.reexports) {
      if (re.names && !re.names.includes(name)) continue;
      const resolved = resolveLocal(re.spec, file, root);
      if (resolved && (await providesName(resolved, name, root, cache, seen))) {
        result = true;
        break;
      }
    }
  }
  providesCache.set(key, result);
  return result;
}

async function traceFrom(
  entry: string,
  targets: string[],
  root: string,
  cache: Map<string, ModuleInfo>,
): Promise<BoundaryTrace | null> {
  const seen = new Set<string>();
  const queue: { file: string; wanted: string[] | null; chain: string[]; client: string | null }[] = [
    { file: entry, wanted: null, chain: [relative(root, entry)], client: null },
  ];
  let lazyHit: BoundaryTrace | null = null;
  while (queue.length) {
    const { file, wanted, chain, client } = queue.shift()!;
    if (seen.has(file)) continue;
    seen.add(file);
    const info = await loadModule(file, cache);
    const firstClient = client ?? (info.isClient ? relative(root, file) : null);

    const staticHit = info.valueImports.map((i) => matchesTarget(i.spec, targets)).find(Boolean);
    if (staticHit) {
      return {
        route: chain[0],
        dep: staticHit,
        chain: [...chain, staticHit],
        firstClientBoundary: firstClient,
        lazy: false,
      };
    }
    if (!lazyHit) {
      const dynHit = info.dynamicImports.map((s) => matchesTarget(s, targets)).find(Boolean);
      if (dynHit) {
        lazyHit = {
          route: chain[0],
          dep: dynHit,
          chain: [...chain, `import(${dynHit})`],
          firstClientBoundary: firstClient,
          lazy: true,
        };
      }
    }
    for (const edge of await nextEdges(file, info, wanted, root, cache)) {
      if (!seen.has(edge.resolved)) {
        queue.push({
          file: edge.resolved,
          wanted: edge.names,
          chain: [...chain, relative(root, edge.resolved)],
          client: firstClient,
        });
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
