import { z } from "zod";
import { normalizeAuditUrl } from "./url";

/** Audit strategy = which PageSpeed form factor to measure. */
export const auditStrategySchema = z.enum(["mobile", "desktop"]);
export type AuditStrategy = z.infer<typeof auditStrategySchema>;

/**
 * Audit-target URL (server-side). Thin zod wrapper over the zod-free
 * normalizeAuditUrl, so client and server share one SSRF guard + normalization.
 * Emits the normalized URL; surfaces the helper's message on failure.
 */
export const auditUrlSchema = z.string().transform((value, ctx) => {
  const result = normalizeAuditUrl(value);
  if (!result.ok) {
    ctx.addIssue({ code: "custom", message: result.error });
    return z.NEVER;
  }
  return result.url;
});

/**
 * Raw PageSpeed Insights v5 response — only the fields the adapter reads.
 * Unknown keys are stripped (Zod default), so the huge response stays cheap.
 */
const lighthouseAuditSchema = z.object({
  id: z.string().optional(),
  title: z.string().optional(),
  description: z.string().optional(),
  score: z.number().nullable().optional(),
  displayValue: z.string().optional(),
  numericValue: z.number().optional(),
  details: z
    .object({
      type: z.string().optional(),
      overallSavingsMs: z.number().optional(),
      overallSavingsBytes: z.number().optional(),
      // `third-party-summary` reports total blocking time here.
      summary: z.object({ wastedMs: z.number().optional(), wastedBytes: z.number().optional() }).optional(),
      // PageSpeed `details.items` is polymorphic (array | object | absent), so accept anything.
      items: z.unknown().optional(),
    })
    .optional(),
});
export type LighthouseAudit = z.infer<typeof lighthouseAuditSchema>;

const lighthouseCategorySchema = z.object({
  score: z.number().nullable().optional(),
});

export const pageSpeedResponseSchema = z.object({
  lighthouseResult: z.object({
    categories: z.object({
      performance: lighthouseCategorySchema.optional(),
      accessibility: lighthouseCategorySchema.optional(),
      "best-practices": lighthouseCategorySchema.optional(),
      seo: lighthouseCategorySchema.optional(),
    }),
    audits: z.record(z.string(), lighthouseAuditSchema),
  }),
});
export type PageSpeedResponse = z.infer<typeof pageSpeedResponseSchema>;
