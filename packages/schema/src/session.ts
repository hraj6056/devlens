import { z } from "zod";

/**
 * Interactive-session profiling *input* contract. A session is an imperative fixture — a
 * declarative click/type/wait matrix the CLI replays N times under a headless CDP heap
 * sampler to surface allocations that survive a final GC (leaks compounded by interaction,
 * not load-time footprint). Kept in its own file (.devlens/sessions/*.json), NOT in
 * .devlensrc.json: that file is the stable policy contract; these are volatile flows.
 *
 * The *output* (SessionLeakReport) lives in ./runtime next to the rest of the run payload.
 */
export const sessionStepSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("click"), selector: z.string() }),
  z.object({
    action: z.literal("waitFor"),
    selector: z.string(),
    timeoutMs: z.number().int().positive().default(10_000),
  }),
  z.object({ action: z.literal("type"), selector: z.string(), text: z.string() }),
  z.object({ action: z.literal("scroll"), selector: z.string().optional() }),
  z.object({ action: z.literal("wait"), ms: z.number().int().positive() }),
]);
export type SessionStep = z.infer<typeof sessionStepSchema>;

export const sessionConfigSchema = z
  .object({
    targetUrl: z.string().url(),
    /** How many times to replay the step matrix — leaks compound across iterations. */
    iterations: z.number().int().positive().max(100).default(5),
    /** Pause after each step so React commits / layouts settle before the next action. */
    settleMs: z.number().int().nonnegative().default(200),
    steps: z.array(sessionStepSchema).min(1),
  })
  .strict();
export type SessionConfig = z.infer<typeof sessionConfigSchema>;
