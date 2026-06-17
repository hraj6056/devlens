import { z } from "zod";

/** Request body for POST /api/architecture. */
export const architectureRequestSchema = z.object({
  description: z.string().trim().min(3, "Describe the feature in a few words").max(2000),
});
export type ArchitectureRequest = z.infer<typeof architectureRequestSchema>;

/**
 * Architecture plan as returned by the model. `source` and `feature` are added
 * by the service, so the model output omits them.
 */
export const architecturePlanModelSchema = z.object({
  requirements: z.array(z.string()),
  folderStructure: z.string(),
  componentTree: z.array(z.object({ name: z.string(), description: z.string() })),
  stateManagement: z.string(),
  apiLayer: z.array(z.string()),
  hooks: z.array(z.object({ name: z.string(), purpose: z.string() })),
  types: z.array(z.string()),
  testingStrategy: z.array(z.string()),
  performanceConsiderations: z.array(z.string()),
});
export type ArchitecturePlanModel = z.infer<typeof architecturePlanModelSchema>;
