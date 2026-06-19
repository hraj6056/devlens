import type { MemoryGroup, MemoryReport } from "./types";

/** Minimal shape of a V8/Chrome heap snapshot we read. */
export type HeapSnapshot = {
  snapshot: { meta: { node_fields: string[]; node_types: unknown[] } };
  nodes: number[];
  strings: string[];
};

// Constructors too generic to flag as a leak — every page has thousands.
const GENERIC_CTORS = new Set(["Object", "Array", "Map", "Set", "WeakMap", "WeakSet", "system"]);

/** Human-readable byte size. */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/** Cheap structural guard — avoids running Zod over a multi-million-int array. */
export function isHeapSnapshot(json: unknown): json is HeapSnapshot {
  if (typeof json !== "object" || json === null) return false;
  const j = json as Record<string, unknown>;
  const meta = (j.snapshot as { meta?: { node_fields?: unknown } } | undefined)?.meta;
  return (
    Array.isArray(meta?.node_fields) &&
    Array.isArray(j.nodes) &&
    Array.isArray(j.strings) &&
    (meta.node_fields as unknown[]).includes("self_size")
  );
}

function topGroups(map: Map<string, MemoryGroup>, limit: number, minBytes = 0): MemoryGroup[] {
  return [...map.values()]
    .filter((g) => g.bytes > minBytes)
    .sort((a, b) => b.bytes - a.bytes)
    .slice(0, limit);
}

function add(map: Map<string, MemoryGroup>, name: string, bytes: number) {
  const cur = map.get(name);
  if (cur) {
    cur.count++;
    cur.bytes += bytes;
  } else {
    map.set(name, { name, count: 1, bytes });
  }
}

/**
 * Single-pass analysis of a heap snapshot. Aggregates self size by node type and
 * object constructor, counts detached DOM nodes, and finds duplicated strings —
 * then derives leak/cost findings. Pure and deterministic.
 */
export function analyzeSnapshot(snapshot: HeapSnapshot): MemoryReport {
  const fields = snapshot.snapshot.meta.node_fields;
  const typeNames = (snapshot.snapshot.meta.node_types[0] as string[]) ?? [];
  const stride = fields.length;
  const iType = fields.indexOf("type");
  const iName = fields.indexOf("name");
  const iSize = fields.indexOf("self_size");
  const iDetached = fields.indexOf("detachedness"); // -1 in older snapshots
  const { nodes, strings } = snapshot;

  let totalBytes = 0;
  let nodeCount = 0;
  let detachedNodeCount = 0;
  let detachedBytes = 0;

  const byType = new Map<string, MemoryGroup>();
  const byConstructor = new Map<string, MemoryGroup>();
  const byString = new Map<string, MemoryGroup>();

  for (let i = 0; i < nodes.length; i += stride) {
    const typeName = typeNames[nodes[i + iType]] ?? "unknown";
    const name = iName >= 0 ? (strings[nodes[i + iName]] ?? "") : "";
    const size = iSize >= 0 ? nodes[i + iSize] : 0;
    nodeCount++;
    totalBytes += size;

    add(byType, typeName, size);

    if (typeName === "object" && name) add(byConstructor, name, size);
    // Only plain `string` nodes hold their value in `name`; concatenated/sliced
    // string nodes carry a placeholder label ("(concatenated string)"), so
    // grouping those by name would invent fake duplicates.
    if (typeName === "string" && name) add(byString, name, size);

    const detached = (iDetached >= 0 && nodes[i + iDetached] === 2) || name.startsWith("Detached ");
    if (detached) {
      detachedNodeCount++;
      detachedBytes += size;
    }
  }

  const heaviestTypes = topGroups(byType, 8);
  const heaviestConstructors = topGroups(byConstructor, 8);
  // Only strings duplicated across many nodes are worth surfacing.
  const duplicateStrings = [...byString.values()]
    .filter((g) => g.count >= 5 && g.bytes > 1024)
    .sort((a, b) => b.bytes - a.bytes)
    .slice(0, 8)
    .map((g) => ({ ...g, name: g.name.length > 80 ? `${g.name.slice(0, 77)}…` : g.name }));

  const suspectedLeaks: string[] = [];
  if (detachedNodeCount > 0) {
    suspectedLeaks.push(
      `${detachedNodeCount} detached DOM node(s) holding ${formatBytes(detachedBytes)} — removed elements still referenced from JS (classic leak).`,
    );
  }
  if (duplicateStrings.length > 0) {
    const top = duplicateStrings[0];
    suspectedLeaks.push(
      `String "${top.name}" is duplicated ${top.count}× (${formatBytes(top.bytes)}) — intern/dedupe it.`,
    );
  }
  // Flag a leak only for a *named* constructor with many instances — generic
  // Object/Array/Map counts are noise on any page.
  const growthCtor = heaviestConstructors.find((c) => c.count > 1000 && !GENERIC_CTORS.has(c.name));
  if (growthCtor) {
    suspectedLeaks.push(
      `${growthCtor.count.toLocaleString()} ${growthCtor.name} instances retain ${formatBytes(growthCtor.bytes)} — check for unbounded growth (caches, listeners, arrays).`,
    );
  }
  if (suspectedLeaks.length === 0) {
    suspectedLeaks.push(
      "No detached nodes or obvious duplication found. Heaviest retainers are listed below.",
    );
  }

  return {
    totalBytes,
    nodeCount,
    heaviestTypes,
    heaviestConstructors,
    detachedNodeCount,
    detachedBytes,
    duplicateStrings,
    suspectedLeaks,
  };
}
