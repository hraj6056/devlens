import { z } from "zod";

/** Gemini's explanation of a heap report — validated before it reaches the UI. */
export const memoryAiModelSchema = z.object({
  verdict: z.enum(["Healthy", "Minor concerns", "Leak likely"]),
  summary: z.string(),
  insights: z.array(
    z.object({
      title: z.string(),
      severity: z.enum(["High", "Medium", "Low"]),
      detail: z.string(),
      fix: z.string(),
    }),
  ),
});
export type MemoryAiResult = z.infer<typeof memoryAiModelSchema>;
