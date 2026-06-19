import { describe, expect, it } from "vitest";
import { analyzeSnapshot, isHeapSnapshot, type HeapSnapshot } from "./analyzer";

// node_fields order matches Chrome: [type, name, id, self_size, edge_count, detachedness]
const FIELDS = ["type", "name", "id", "self_size", "edge_count", "detachedness"];
// type indices into node_types[0]:
const TYPES = ["hidden", "array", "string", "object", "code", "closure", "concatenated string"]; // 0..6

// strings table; node `name` indexes into it.
const STRINGS = [
  "",
  "Detached HTMLDivElement",
  "MyComponent",
  "repeated-config-value",
  "Window",
  "(concatenated string)",
  "Object",
];

function node(typeIdx: number, nameIdx: number, selfSize: number, detached = 0): number[] {
  return [typeIdx, nameIdx, 0, selfSize, 0, detached];
}

function snapshot(nodes: number[][]): HeapSnapshot {
  return {
    snapshot: { meta: { node_fields: FIELDS, node_types: [TYPES] } },
    nodes: nodes.flat(),
    strings: STRINGS,
  };
}

describe("isHeapSnapshot", () => {
  it("accepts a well-formed snapshot and rejects junk", () => {
    expect(isHeapSnapshot(snapshot([node(3, 2, 100)]))).toBe(true);
    expect(isHeapSnapshot({ foo: 1 })).toBe(false);
    expect(isHeapSnapshot(null)).toBe(false);
  });
});

describe("analyzeSnapshot", () => {
  it("sums self size, counts nodes, and ranks heaviest types", () => {
    const r = analyzeSnapshot(
      snapshot([
        node(3, 2, 500), // object MyComponent
        node(2, 3, 200), // string
        node(1, 0, 50), // array
      ]),
    );
    expect(r.totalBytes).toBe(750);
    expect(r.nodeCount).toBe(3);
    expect(r.heaviestTypes[0]).toMatchObject({ name: "object", bytes: 500 });
  });

  it("flags detached DOM nodes (by detachedness flag and by name)", () => {
    const r = analyzeSnapshot(
      snapshot([
        node(3, 1, 300, 2), // detached via flag (detachedness=2) + name "Detached ..."
        node(3, 2, 100, 0), // attached
      ]),
    );
    expect(r.detachedNodeCount).toBe(1);
    expect(r.detachedBytes).toBe(300);
    expect(r.suspectedLeaks.some((f) => /detached/i.test(f))).toBe(true);
  });

  it("detects duplicated strings (count >= 5, > 1KB)", () => {
    const dup = Array.from({ length: 6 }, () => node(2, 3, 400)); // 6 copies of strings[3], 2400 bytes
    const r = analyzeSnapshot(snapshot(dup));
    const found = r.duplicateStrings.find((s) => s.name === "repeated-config-value");
    expect(found).toBeDefined();
    expect(found?.count).toBe(6);
    expect(r.suspectedLeaks.some((f) => /duplicated/i.test(f))).toBe(true);
  });

  it("groups heaviest object constructors by name", () => {
    const r = analyzeSnapshot(
      snapshot([node(3, 2, 100), node(3, 2, 150), node(3, 4, 60)]), // MyComponent×2, Window×1
    );
    const ctor = r.heaviestConstructors.find((c) => c.name === "MyComponent");
    expect(ctor).toMatchObject({ count: 2, bytes: 250 });
  });

  it("does NOT treat concatenated-string placeholders as duplicates", () => {
    // 10 concatenated-string nodes all share the placeholder name "(concatenated string)".
    const concat = Array.from({ length: 10 }, () => node(6, 5, 500));
    const r = analyzeSnapshot(snapshot(concat));
    expect(r.duplicateStrings.find((s) => s.name.includes("concatenated string"))).toBeUndefined();
    expect(r.suspectedLeaks.some((f) => /duplicated/i.test(f))).toBe(false);
  });

  it("does NOT flag generic Object constructors as a leak", () => {
    const objs = Array.from({ length: 2000 }, () => node(3, 6, 50)); // 2000 "Object" instances
    const r = analyzeSnapshot(snapshot(objs));
    expect(r.heaviestConstructors[0]).toMatchObject({ name: "Object", count: 2000 });
    expect(r.suspectedLeaks.some((f) => /unbounded growth/i.test(f))).toBe(false);
  });
});
