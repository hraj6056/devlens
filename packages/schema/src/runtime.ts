import { z } from "zod";

/** Runtime-audit contracts (headless-Chrome a11y + coverage + heap). Shared by the
 *  @devlens/core engine, the audit-runner route, the /audit UI, and @devlens/cli.
 *  zod-first so the CLI can validate run files; types are inferred (single source). */

export const axeImpactSchema = z.enum(["minor", "moderate", "serious", "critical"]).nullable();
export type AxeImpact = z.infer<typeof axeImpactSchema>;

export const axeViolationSchema = z.object({
  id: z.string(),
  impact: axeImpactSchema,
  help: z.string(),
  helpUrl: z.string(),
  /** Number of DOM nodes affected. */
  count: z.number(),
  /** A few example offending selectors. */
  selectors: z.array(z.string()),
});
export type AxeViolation = z.infer<typeof axeViolationSchema>;

/** Original-source location of the largest unused block in a chunk, resolved via
 *  the chunk's source map (only present when maps are available — local CI build). */
export const coverageSourceSchema = z.object({
  file: z.string(),
  line: z.number(),
  column: z.number(),
  name: z.string().nullable(),
});
export type CoverageSource = z.infer<typeof coverageSourceSchema>;

export const coverageFileSchema = z.object({
  url: z.string(),
  totalBytes: z.number(),
  unusedBytes: z.number(),
  unusedPct: z.number(),
  /** Where the biggest unused span maps back to in source, if a source map resolved. */
  source: coverageSourceSchema.nullable().optional(),
});
export type CoverageFile = z.infer<typeof coverageFileSchema>;

/** A heap allocation surviving GC, mapped back to the source line that allocated it
 *  (from the CDP sampling heap profiler; only resolved when source maps are available). */
export const memoryHotspotSchema = z.object({
  file: z.string(),
  line: z.number(),
  column: z.number(),
  functionName: z.string(),
  /** Bytes retained at this frame after a forced GC during load. */
  bytes: z.number(),
});
export type MemoryHotspot = z.infer<typeof memoryHotspotSchema>;

/** A main-thread-blocking event observed live during the interaction loop. `sync-xhr` and
 *  `long-task` genuinely block paint (confirmed); `slow-request` is wall-clock-slow (suspect). */
export const blockingCallSchema = z.object({
  kind: z.enum(["sync-xhr", "long-task", "slow-request"]),
  url: z.string().optional(), // absent for long-task
  method: z.string().optional(),
  durationMs: z.number(),
});
export type BlockingCall = z.infer<typeof blockingCallSchema>;

/** Post-GC survivors after an interactive-session loop, source-mapped — the leak report.
 *  The `sessionConfig` *input* (the click matrix) lives in ./session; this is its output. */
export const sessionLeakReportSchema = z.object({
  targetUrl: z.string(),
  iterations: z.number(),
  steps: z.number(),
  /** Allocations still retained after the final forced GC, mapped to source. */
  hotspots: z.array(memoryHotspotSchema),
  /** Retained JS heap (bytes) after a GC at the end of each iteration — the leak curve. */
  memoryTimeline: z.array(z.number()).optional(),
  /** Main-thread-blocking events seen during the loop (sync XHR, long tasks, slow requests). */
  blockingCalls: z.array(blockingCallSchema).optional(),
});
export type SessionLeakReport = z.infer<typeof sessionLeakReportSchema>;

/** DevTools-style line-level coverage for one source file: the original source + which 1-indexed
 *  lines executed (`usedLines`) vs are dead (`unusedLines`). Lines in neither are unmapped (neutral).
 *  Resolved via the chunk's source map (sourcesContent); present only on the source-maps CI build. */
export const coverageHeatmapFileSchema = z.object({
  file: z.string(),
  source: z.string(),
  usedLines: z.array(z.number()),
  unusedLines: z.array(z.number()),
});
export type CoverageHeatmapFile = z.infer<typeof coverageHeatmapFileSchema>;

/** Ground-truth runtime audit from headless Chrome — a11y + real coverage + heap. */
export const runtimeAuditPayloadSchema = z.object({
  url: z.string(),
  accessibility: z.object({ violations: z.array(axeViolationSchema), passes: z.number() }),
  coverage: z.array(coverageFileSchema),
  /** Total unused bytes across all coverage files. */
  totalUnusedBytes: z.number(),
  totalBytes: z.number(),
  heap: z.object({ jsHeapUsed: z.number(), jsHeapTotal: z.number() }),
  /** Load-time allocation hotspots mapped to source (present when maps resolved). */
  memoryHotspots: z.array(memoryHotspotSchema).optional(),
  /** Interactive-session leak report (present only on `devlens run --session`). */
  sessionLeaks: sessionLeakReportSchema.optional(),
  /** DevTools-style line-level coverage per source file (source-maps build only). */
  coverageHeatmap: z.array(coverageHeatmapFileSchema).optional(),
});
export type RuntimeAuditPayload = z.infer<typeof runtimeAuditPayloadSchema>;
