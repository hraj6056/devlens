import { z } from "zod";

/**
 * Webpack/Next `stats.json` — only the fields the analyzer reads, all optional
 * and loosely typed (stats vary by webpack version / config). Unknown keys are stripped.
 */
export const statsSchema = z.object({
  assets: z
    .array(
      z.object({
        name: z.string().optional(),
        size: z.number().optional(),
      }),
    )
    .optional(),
  chunks: z
    .array(
      z.object({
        names: z.array(z.string()).optional(),
        size: z.number().optional(),
        initial: z.boolean().optional(),
        entry: z.boolean().optional(),
      }),
    )
    .optional(),
  modules: z
    .array(
      z.object({
        name: z.string().optional(),
        size: z.number().optional(),
      }),
    )
    .optional(),
});
export type WebpackStats = z.infer<typeof statsSchema>;
