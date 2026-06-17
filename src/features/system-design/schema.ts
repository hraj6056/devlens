import { z } from "zod";

/** Request body for POST /api/system-design. */
export const systemDesignRequestSchema = z.object({
  description: z.string().trim().min(3, "Describe the system in a few words").max(2000),
});
export type SystemDesignRequest = z.infer<typeof systemDesignRequestSchema>;

/**
 * System design as returned by the model. `source` and `system` are added by
 * the service. `diagram` is Mermaid syntax (flowchart).
 */
export const systemDesignModelSchema = z.object({
  architecture: z.string(),
  diagram: z.string(),
  routing: z.array(z.string()),
  caching: z.array(z.string()),
  prefetching: z.array(z.string()),
  pagination: z.array(z.string()),
  errorBoundaries: z.array(z.string()),
  lazyLoading: z.array(z.string()),
  folderStructure: z.string(),
  dataFlow: z.string(),
  tradeoffs: z.array(z.object({ choice: z.string(), tradeoff: z.string() })),
});
export type SystemDesignModel = z.infer<typeof systemDesignModelSchema>;
