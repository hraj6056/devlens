import { z } from "zod";

/** Audit strategy = which PageSpeed form factor to measure. */
export const auditStrategySchema = z.enum(["mobile", "desktop"]);
export type AuditStrategy = z.infer<typeof auditStrategySchema>;

const PRIVATE_HOST_PATTERNS = [
  /^localhost$/i,
  /^127\./,
  /^0\./,
  /^10\./,
  /^192\.168\./,
  /^172\.(1[6-9]|2\d|3[0-1])\./,
  /^169\.254\./, // link-local + cloud metadata (169.254.169.254)
  /^::1$/,
  /^fc00:/i,
  /^fe80:/i,
  /\.local$/i,
];

/**
 * Audit-target URL. User input → guard against SSRF: only http/https,
 * reject loopback / private / link-local hosts so the server can't be
 * tricked into probing internal services.
 */
export const auditUrlSchema = z
  .string()
  .trim()
  .min(1, "URL is required")
  // Prefix bare hosts with https://, but leave an explicit scheme intact so a
  // non-http(s) scheme reaches (and is rejected by) the protocol guard below.
  .transform((value) => (/^[a-z][a-z0-9+.-]*:\/\//i.test(value) ? value : `https://${value}`))
  .refine((value) => URL.canParse(value), { message: "Enter a valid URL" })
  .refine(
    (value) => {
      const { protocol } = new URL(value);
      return protocol === "http:" || protocol === "https:";
    },
    { message: "Only http and https URLs are allowed" },
  )
  .refine(
    (value) => {
      const host = new URL(value).hostname;
      return !PRIVATE_HOST_PATTERNS.some((pattern) => pattern.test(host));
    },
    { message: "Internal and private hosts are not allowed" },
  );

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
