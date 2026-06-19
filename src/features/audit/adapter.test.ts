import { describe, expect, it } from "vitest";
import { normalizePageSpeed } from "./adapter";
import type { PageSpeedResponse } from "./schema";

const ctx = {
  url: "https://example.com",
  strategy: "mobile" as const,
  fetchedAt: "2026-06-19T00:00:00.000Z",
};

function response(audits: Record<string, unknown>): PageSpeedResponse {
  return {
    lighthouseResult: {
      categories: { performance: { score: 0.5 } },
      audits,
    },
  } as unknown as PageSpeedResponse;
}

describe("normalizePageSpeed diagnostics", () => {
  it("extracts and sorts render-blocking resources by wasted time (worst first)", () => {
    const report = normalizePageSpeed(
      response({
        "render-blocking-resources": {
          details: {
            type: "opportunity",
            items: [
              { url: "https://x/a.css", wastedMs: 120 },
              { url: "https://x/b.js", wastedMs: 540 },
              { notAUrl: true },
            ],
          },
        },
      }),
      ctx,
    );
    const rb = report.diagnostics!.renderBlocking;
    expect(rb).toEqual([
      { url: "https://x/b.js", wastedMs: 540 },
      { url: "https://x/a.css", wastedMs: 120 },
    ]);
  });

  it("reads numeric + byte diagnostics from the right audits", () => {
    const report = normalizePageSpeed(
      response({
        "bootup-time": { numericValue: 1175.6 },
        "mainthread-work-breakdown": { numericValue: 2403.2 },
        "unused-javascript": { details: { overallSavingsBytes: 215040 } },
        "legacy-javascript": { details: { overallSavingsBytes: 0 } },
        "third-party-summary": { details: { summary: { wastedMs: 250 } } },
      }),
      ctx,
    );
    const d = report.diagnostics!;
    expect(d.bootupTimeMs).toBe(1176); // rounded
    expect(d.mainThreadWorkMs).toBe(2403);
    expect(d.unusedJsBytes).toBe(215040);
    expect(d.legacyJsBytes).toBe(0);
    expect(d.thirdPartyMs).toBe(250);
  });

  it("defaults missing diagnostic audits to zero / empty", () => {
    const d = normalizePageSpeed(response({}), ctx).diagnostics!;
    expect(d).toEqual({
      renderBlocking: [],
      bootupTimeMs: 0,
      mainThreadWorkMs: 0,
      unusedJsBytes: 0,
      legacyJsBytes: 0,
      thirdPartyMs: 0,
    });
  });
});
