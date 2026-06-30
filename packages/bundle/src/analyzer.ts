import type { WebpackStats } from "./schema";
import type { BundleReport, DuplicatePackage, SizedItem } from "./types";

const LARGE_MODULE_BYTES = 100 * 1024;

/** Human-readable byte size. */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Resolve a webpack *synthetic* module name to the real resource path. Webpack/Next wrap the
 * actual file in loader chains and virtual modules that all still contain `node_modules/`, which
 * otherwise inflate duplicate-copy counts (e.g. one lucide-react shows as 27 `__barrel_optimize__`
 * slices). Unwrap them:
 *   - loader chains `prefix!=!resource` / `a!b!resource` → take the segment after the last `!`
 *   - leading `css ` prefix on CSS modules
 *   - query strings (`?names=…`, `?{"path":…}`) and `.webpack[…]` suffixes
 * Genuine nested copies (`./node_modules/dep/node_modules/x`) have no loader chain → unchanged.
 */
function realResource(name: string): string {
  let r = name.includes("!") ? name.slice(name.lastIndexOf("!") + 1) : name;
  r = r.replace(/^css\s+/, "");
  r = r.replace(/\?.*$/, "");
  r = r.replace(/\.webpack\[.*$/, "");
  return r;
}

/** Extract `{ pkg, location }` from a webpack module name, or null if not a (real) node_modules module. */
function parsePackage(name: string): { pkg: string; location: string } | null {
  const resource = realResource(name);
  const marker = "node_modules/";
  const last = resource.lastIndexOf(marker);
  if (last === -1) return null;
  const after = resource.slice(last + marker.length);
  const segments = after.split("/");
  const pkg = segments[0]?.startsWith("@") ? `${segments[0]}/${segments[1] ?? ""}` : segments[0];
  if (!pkg) return null;
  // Everything up to (and including) this node_modules marks which copy it is. Using the
  // unwrapped resource means barrel/CSS synthetics collapse to the one real install path.
  const location = resource.slice(0, last + marker.length);
  return { pkg, location };
}

function cleanModuleName(name: string): string {
  const resource = realResource(name);
  const idx = resource.lastIndexOf("node_modules/");
  return idx === -1 ? resource.replace(/^\.\//, "") : resource.slice(idx);
}

/**
 * Analyze a webpack/Next stats object into a stable report.
 * Pure: deterministic, no I/O. This is the heart of the bundle module.
 */
export function analyzeStats(stats: WebpackStats): BundleReport {
  const assets = stats.assets ?? [];
  const chunks = stats.chunks ?? [];
  const modules = stats.modules ?? [];

  const sizedAssets: SizedItem[] = assets
    .filter((a) => a.name && !a.name.endsWith(".map") && typeof a.size === "number")
    .map((a) => ({ name: a.name as string, bytes: a.size as number }));

  const totalBytes = sizedAssets.reduce((sum, a) => sum + a.bytes, 0);
  const largestAssets = [...sizedAssets].sort((a, b) => b.bytes - a.bytes).slice(0, 8);

  const initialBytes = chunks.filter((c) => c.initial || c.entry).reduce((sum, c) => sum + (c.size ?? 0), 0);
  const asyncChunkCount = chunks.filter((c) => c.initial === false).length;

  let vendorBytes = 0;
  let appBytes = 0;
  const packageLocations = new Map<string, Set<string>>();
  const sizedModules: SizedItem[] = [];

  for (const mod of modules) {
    if (!mod.name || typeof mod.size !== "number") continue;
    const parsed = parsePackage(mod.name);
    if (parsed) {
      vendorBytes += mod.size;
      const set = packageLocations.get(parsed.pkg) ?? new Set<string>();
      set.add(parsed.location);
      packageLocations.set(parsed.pkg, set);
    } else {
      appBytes += mod.size;
    }
    sizedModules.push({ name: cleanModuleName(mod.name), bytes: mod.size });
  }

  const largestModules = sizedModules.sort((a, b) => b.bytes - a.bytes).slice(0, 8);

  const duplicatePackages: DuplicatePackage[] = [...packageLocations.entries()]
    .filter(([, locations]) => locations.size > 1)
    .map(([name, locations]) => ({ name, copies: locations.size, locations: [...locations] }))
    .sort((a, b) => b.copies - a.copies);

  const suggestions: string[] = [];
  if (duplicatePackages.length) {
    suggestions.push(
      `Deduplicate ${duplicatePackages.length} package(s) with multiple copies (e.g. ${duplicatePackages[0].name}) via npm dedupe or package.json overrides.`,
    );
  }
  const biggest = largestModules[0];
  if (biggest && biggest.bytes > LARGE_MODULE_BYTES) {
    suggestions.push(
      `Largest module is ${formatBytes(biggest.bytes)} (${biggest.name}). Code-split it or find a lighter alternative.`,
    );
  }
  if (modules.length && asyncChunkCount === 0) {
    suggestions.push(
      "No async chunks detected — introduce dynamic imports to defer below-the-fold/route code.",
    );
  }
  if (appBytes > 0 && vendorBytes > appBytes * 2) {
    suggestions.push(
      `Vendor code (${formatBytes(vendorBytes)}) dominates app code (${formatBytes(appBytes)}). Audit large deps and import submodules to tree-shake.`,
    );
  }
  if (!suggestions.length) {
    suggestions.push("No major issues detected. Keep an eye on the largest chunks as the app grows.");
  }

  return {
    totalBytes,
    assetCount: sizedAssets.length,
    moduleCount: sizedModules.length,
    initialBytes,
    asyncChunkCount,
    vendorBytes,
    appBytes,
    largestAssets,
    largestModules,
    duplicatePackages,
    suggestions,
  };
}
