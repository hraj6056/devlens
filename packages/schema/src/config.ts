import { z } from "zod";

/**
 * `.devlensrc.json` — the performance invariant contract teams check into their repo
 * root, next to the GitHub workflow. `devlens check` reads the latest ledgers
 * (.devlens/history) and fails the build (exit 1) on any breach. Strict object so a
 * typo'd key is a loud error, not a silently-ignored rule. All fields optional — an
 * empty `{}` (or no file at all) resolves to DEFAULT_DEVLENS_CONFIG.
 */
export const DEVLENSRC_FILENAME = ".devlensrc.json";

export const devLensConfigSchema = z
  .object({
    /** Max heavy deps allowed in a route's *static* entry graph (clientBoundaries where !lazy). */
    maxEntryBundleLeaks: z.number().int().nonnegative().default(0),
    /** When false, any `thread-offload` insight (blocking main-thread compute) fails the gate. */
    allowThreadBlockingCompute: z.boolean().default(true),
    /** Ceiling on aggregate load-time heap retention (sum of run memoryHotspots[].bytes). */
    maxLoadTimeMemoryBytes: z
      .number()
      .int()
      .positive()
      .default(5 * 1024 * 1024),
    /**
     * Ratchet: fail when total downloaded JS grows vs the previous committed run, even if it
     * sits under any absolute ceiling. Catches the commit that introduces the bloat. Off by
     * default — needs ≥2 runs in .devlens/history to have a baseline.
     */
    failOnRegression: z.boolean().default(false),
    /** Slack on the regression ratchet so minification/hash noise doesn't flap the gate. */
    regressionToleranceBytes: z
      .number()
      .int()
      .nonnegative()
      .default(10 * 1024),
  })
  .strict();
export type DevLensConfig = z.infer<typeof devLensConfigSchema>;

/** Resolved config when no `.devlensrc.json` is present. */
export const DEFAULT_DEVLENS_CONFIG: DevLensConfig = devLensConfigSchema.parse({});

export const CHECK_SCHEMA_VERSION = 1;

export const checkViolationSchema = z.object({
  rule: z.enum(["entry-bundle-leak", "thread-blocking-compute", "memory-ceiling", "bundle-regression"]),
  message: z.string(),
  detail: z.string().optional(),
});
export type CheckViolation = z.infer<typeof checkViolationSchema>;

/**
 * `check_latest.json` — structured verdict written beside the ledgers so the Studio
 * dashboard can render a "Build status" banner without re-running the gate.
 */
export const checkResultSchema = z.object({
  schemaVersion: z.literal(CHECK_SCHEMA_VERSION),
  ts: z.string(),
  passed: z.boolean(),
  violations: z.array(checkViolationSchema),
  config: devLensConfigSchema,
});
export type CheckResult = z.infer<typeof checkResultSchema>;
