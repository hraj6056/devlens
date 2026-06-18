import { describe, expect, it } from "vitest";
import { changedCount, diffLines } from "./diff";

describe("diffLines", () => {
  it("marks identical input as all-equal", () => {
    const rows = diffLines("a\nb\nc", "a\nb\nc");
    expect(rows).toHaveLength(3);
    expect(rows.every((r) => r.type === "equal")).toBe(true);
    expect(changedCount(rows)).toBe(0);
    // line numbers align on both sides
    expect(rows.map((r) => [r.leftNo, r.rightNo])).toEqual([
      [1, 1],
      [2, 2],
      [3, 3],
    ]);
  });

  it("pairs a del immediately followed by an add into one changed row", () => {
    const rows = diffLines("const x = 1;", "const x = 2;");
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ type: "del", left: "const x = 1;", right: "const x = 2;" });
    expect(changedCount(rows)).toBe(1);
  });

  it("represents a pure insertion as an add row (no left side)", () => {
    const rows = diffLines("a\nc", "a\nb\nc");
    const add = rows.find((r) => r.type === "add");
    expect(add).toBeDefined();
    expect(add?.right).toBe("b");
    expect(add?.left).toBeUndefined();
    expect(rows.filter((r) => r.type === "equal")).toHaveLength(2);
  });

  it("represents a pure deletion as a del row (no right side)", () => {
    const rows = diffLines("a\nb\nc", "a\nc");
    const del = rows.find((r) => r.type === "del");
    expect(del).toBeDefined();
    expect(del?.left).toBe("b");
    expect(del?.right).toBeUndefined();
  });

  it("normalizes CRLF line endings", () => {
    const rows = diffLines("a\r\nb", "a\r\nb");
    expect(rows.every((r) => r.type === "equal")).toBe(true);
    expect(rows[0].left).toBe("a");
  });

  it("handles empty original (all additions)", () => {
    const rows = diffLines("", "x\ny");
    // "" splits to [""], so one equal empty line + additions is acceptable;
    // assert every produced line is present on the right.
    expect(rows.some((r) => r.right === "x")).toBe(true);
    expect(rows.some((r) => r.right === "y")).toBe(true);
  });
});
