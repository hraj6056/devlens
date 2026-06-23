/**
 * Zero-dependency audit-URL validation/normalization. Lives apart from schema.ts so
 * the client (audit form, live validation) can import it WITHOUT pulling zod into the
 * route bundle. The zod `auditUrlSchema` (schema.ts) reuses this for server-side checks.
 */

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

export type AuditUrlResult = { ok: true; url: string } | { ok: false; error: string };

/**
 * Normalize + validate an audit-target URL. Guards against SSRF: only http/https,
 * reject loopback / private / link-local hosts. Bare hosts get an https:// prefix;
 * an explicit non-http(s) scheme is left intact so it's rejected below.
 */
export function normalizeAuditUrl(raw: string): AuditUrlResult {
  const trimmed = raw.trim();
  if (!trimmed) return { ok: false, error: "URL is required" };

  const value = /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  if (!URL.canParse(value)) return { ok: false, error: "Enter a valid URL" };

  const { protocol, hostname } = new URL(value);
  if (protocol !== "http:" && protocol !== "https:") {
    return { ok: false, error: "Only http and https URLs are allowed" };
  }
  if (PRIVATE_HOST_PATTERNS.some((pattern) => pattern.test(hostname))) {
    return { ok: false, error: "Internal and private hosts are not allowed" };
  }
  return { ok: true, url: value };
}

/** Convenience boolean for live input validation (no error message needed). */
export function isValidAuditUrl(raw: string): boolean {
  return normalizeAuditUrl(raw).ok;
}
