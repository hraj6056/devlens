import { describe, expect, it } from "vitest";
import { parsePackageJson } from "./osv";

describe("parsePackageJson", () => {
  it("merges dependencies + devDependencies and strips semver ranges", () => {
    const deps = parsePackageJson(
      JSON.stringify({
        dependencies: { lodash: "^4.17.11", react: "18.2.0" },
        devDependencies: { vitest: "~4.1.9" },
      }),
    );
    expect(deps).toEqual(
      expect.arrayContaining([
        { name: "lodash", version: "4.17.11" },
        { name: "react", version: "18.2.0" },
        { name: "vitest", version: "4.1.9" },
      ]),
    );
    expect(deps).toHaveLength(3);
  });

  it("drops non-semver specs (workspace/git/npm aliases)", () => {
    const deps = parsePackageJson(
      JSON.stringify({
        dependencies: {
          a: "workspace:*",
          b: "git+https://github.com/x/y.git",
          c: "npm:other@1.2.3",
          d: "*",
          e: "2.3.4",
        },
      }),
    );
    expect(deps.map((d) => d.name)).toEqual(["e"]);
  });

  it("returns empty for a package.json with no deps", () => {
    expect(parsePackageJson(JSON.stringify({ name: "x" }))).toEqual([]);
  });
});
