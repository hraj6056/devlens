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
});
export type RuntimeAuditPayload = z.infer<typeof runtimeAuditPayloadSchema>;
