import { z } from "zod";

const categorySchema = z.enum([
  "Re-renders",
  "Memoization",
  "State placement",
  "Effects",
  "Dependencies",
  "Performance",
  "Accessibility",
  "Maintainability",
]);

/** Review as returned by the model. `source` is added by the service. */
export const reviewModelSchema = z.object({
  score: z.number().min(0).max(100),
  summary: z.string(),
  findings: z.array(
    z.object({
      category: categorySchema,
      severity: z.enum(["High", "Medium", "Low"]),
      issue: z.string(),
      suggestion: z.string(),
    }),
  ),
  improvedCode: z.string(),
  explanation: z.string(),
});
export type ReviewModel = z.infer<typeof reviewModelSchema>;
