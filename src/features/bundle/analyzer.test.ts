import { describe, expect, it } from "vitest";
import { analyzeStats, formatBytes } from "@devlens/bundle";
import type { WebpackStats } from "@devlens/bundle";

describe("formatBytes", () => {
  it("formats B / KB / MB", () => {
    expect(formatBytes(512)).toBe("512 B");
    expect(formatBytes(2048)).toBe("2.0 KB");
    expect(formatBytes(5 * 1024 * 1024)).toBe("5.00 MB");
  });
});

describe("analyzeStats", () => {
  const stats: WebpackStats = {
    assets: [
      { name: "main.js", size: 300_000 },
      { name: "vendor.js", size: 700_000 },
      { name: "main.js.map", size: 999_999 }, // sourcemap — must be ignored
    ],
    chunks: [
      { initial: true, entry: true, size: 300_000 },
      { initial: false, size: 50_000 }, // async
      { initial: false, size: 20_000 }, // async
    ],
    modules: [
      { name: "./src/app/page.tsx", size: 40_000 }, // app code
      { name: "./node_modules/react/index.js", size: 120_000 }, // vendor (large)
      { name: "./node_modules/left-pad/index.js", size: 5_000 }, // vendor copy #1
      { name: "./node_modules/x/node_modules/left-pad/index.js", size: 5_000 }, // copy #2 → duplicate
    ],
  };

  const report = analyzeStats(stats);

  it("sums asset bytes and ignores sourcemaps", () => {
    expect(report.totalBytes).toBe(1_000_000);
    expect(report.assetCount).toBe(2);
  });

  it("counts async chunks (initial === false)", () => {
    expect(report.asyncChunkCount).toBe(2);
    expect(report.initialBytes).toBe(300_000);
  });

  it("splits vendor vs app bytes", () => {
    expect(report.appBytes).toBe(40_000);
    expect(report.vendorBytes).toBe(130_000); // 120k + 5k + 5k
  });

  it("detects a package with multiple node_modules copies", () => {
    const dup = report.duplicatePackages.find((d) => d.name === "left-pad");
    expect(dup).toBeDefined();
    expect(dup?.copies).toBe(2);
    expect(report.duplicatePackages.find((d) => d.name === "react")).toBeUndefined();
  });

  it("ranks the largest module first", () => {
    expect(report.largestModules[0].bytes).toBe(120_000);
  });

  it("suggests dedupe when duplicates exist", () => {
    expect(report.suggestions.some((s) => /[Dd]eduplicate/.test(s))).toBe(true);
  });

  it("flags vendor domination", () => {
    // vendor 130k > app 40k * 2 → suggestion present
    expect(report.suggestions.some((s) => /[Vv]endor code/.test(s))).toBe(true);
  });

  it("falls back to a clean-bill suggestion when nothing is wrong", () => {
    const clean = analyzeStats({
      assets: [{ name: "main.js", size: 1000 }],
      chunks: [
        { initial: true, size: 1000 },
        { initial: false, size: 200 },
      ],
      modules: [{ name: "./src/app/page.tsx", size: 1000 }],
    });
    expect(clean.duplicatePackages).toHaveLength(0);
    expect(clean.suggestions).toHaveLength(1);
    expect(clean.suggestions[0]).toMatch(/No major issues/);
  });
});
