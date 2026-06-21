import { describe, expect, it } from "vitest";
import { SourceMapGenerator } from "source-map-js";
import { resolvePosition, snippetAround } from "./resolve";

// Build a real source map: minified line 1 col 10 → original foo.ts line 2 col 4 ("greet").
function fixtureMap(): string {
  const gen = new SourceMapGenerator({ file: "out.js" });
  gen.addMapping({
    generated: { line: 1, column: 10 },
    original: { line: 2, column: 4 },
    source: "foo.ts",
    name: "greet",
  });
  gen.setSourceContent("foo.ts", "export function greet(name) {\n  return `hi ${name}`;\n}\n");
  return gen.toString();
}

describe("resolvePosition", () => {
  it("maps a minified position to the original source", () => {
    const r = resolvePosition(fixtureMap(), 1, 10);
    expect(r.source).toBe("foo.ts");
    expect(r.line).toBe(2);
    expect(r.column).toBe(4);
    expect(r.name).toBe("greet");
    expect(r.snippet).toContain("→ 2");
  });

  it("accepts a parsed object as well as a string", () => {
    const r = resolvePosition(JSON.parse(fixtureMap()), 1, 10);
    expect(r.source).toBe("foo.ts");
  });

  it("returns null source for an unmapped position", () => {
    const r = resolvePosition(fixtureMap(), 99, 0);
    expect(r.source).toBeNull();
  });

  it("throws on an invalid map", () => {
    expect(() => resolvePosition("not json", 1, 0)).toThrow();
  });
});

describe("snippetAround", () => {
  it("marks the target line and includes context", () => {
    const out = snippetAround("a\nb\nc\nd\ne", 3);
    expect(out).toContain("→ 3  c");
    expect(out).toContain("  2  b");
  });
});
