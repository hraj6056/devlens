import { z } from "zod";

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
