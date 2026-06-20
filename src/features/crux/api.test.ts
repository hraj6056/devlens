import { describe, expect, it } from "vitest";
import { parseMetrics, type RawMetric } from "./api";

// Shape mirrors a real CrUX queryRecord response's record.metrics.
const sample: Record<string, RawMetric> = {
  largest_contentful_paint: {
    percentiles: { p75: 2400 },
    histogram: [{ density: 0.8 }, { density: 0.15 }, { density: 0.05 }],
  },
  interaction_to_next_paint: { percentiles: { p75: 320 }, histogram: [{ density: 0.6 }, { density: 0.3 }] },
  cumulative_layout_shift: { percentiles: { p75: "0.30" }, histogram: [{ density: 0.5 }] },
  first_contentful_paint: { percentiles: { p75: 1700 } },
};

describe("parseMetrics", () => {
  const metrics = parseMetrics(sample);
  const by = (label: string) => metrics.find((m) => m.label === label);

  it("rates LCP 2400ms as good and formats seconds", () => {
    expect(by("LCP")).toMatchObject({ rating: "good", display: "2.40 s", p75: 2400 });
  });

  it("rates INP 320ms as needs-improvement", () => {
    expect(by("INP")?.rating).toBe("needs-improvement");
  });

  it("parses CLS string p75 and rates 0.30 as poor", () => {
    expect(by("CLS")).toMatchObject({ rating: "poor", display: "0.30", p75: 0.3 });
  });

  it("rates FCP 1700ms as good", () => {
    expect(by("FCP")?.rating).toBe("good");
  });

  it("fills missing histogram buckets with zero", () => {
    expect(by("FCP")?.distribution).toEqual([0, 0, 0]);
    expect(by("CLS")?.distribution).toEqual([0.5, 0, 0]);
  });

  it("skips metrics with no usable p75", () => {
    const out = parseMetrics({ largest_contentful_paint: { percentiles: {} } });
    expect(out).toHaveLength(0);
  });
});
