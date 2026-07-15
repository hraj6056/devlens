import { z } from "zod";

const KIND = z.enum([
  "client",
  "gateway",
  "loadBalancer",
  "server",
  "service",
  "queue",
  "cache",
  "database",
  "external",
]);

export const diagramGraphSchema = z.object({
  title: z.string().default("Architecture"),
  nodes: z
    .array(
      z.object({
        id: z.string(),
        label: z.string(),
        kind: KIND.catch("service"),
        description: z.string().default(""),
        tech: z.array(z.string()).default([]),
      }),
    )
    .default([]),
  edges: z
    .array(
      z.object({
        source: z.string(),
        target: z.string(),
        label: z.string().optional(),
        animated: z.boolean().optional(),
      }),
    )
    .default([]),
});
