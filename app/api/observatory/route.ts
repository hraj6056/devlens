import { z } from "zod";
import { auditUrlSchema } from "@/src/features/audit/schema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bodySchema = z.object({ url: auditUrlSchema });

/**
 * Mozilla Observatory (v2) security-headers / TLS grade for a host. Free, keyless.
 * Proxied server-side (the URL is SSRF-validated; we only pass the hostname on).
 */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: parsed.error.issues[0]?.message ?? "Invalid URL." }, { status: 400 });
  }
  const host = new URL(parsed.data.url).hostname;

  try {
    const res = await fetch(
      `https://observatory-api.mdn.mozilla.net/api/v2/scan?host=${encodeURIComponent(host)}`,
      { method: "POST", signal: AbortSignal.timeout(25_000) },
    );
    if (!res.ok) return Response.json({ error: `Observatory error (${res.status}).` }, { status: 502 });
    const d = (await res.json()) as {
      grade?: string;
      score?: number;
      tests_failed?: number;
      tests_passed?: number;
      tests_quantity?: number;
      details_url?: string;
      error?: string | null;
    };
    if (d.error) return Response.json({ error: d.error }, { status: 502 });
    return Response.json({
      host,
      grade: d.grade ?? "?",
      score: d.score ?? 0,
      failed: d.tests_failed ?? 0,
      passed: d.tests_passed ?? 0,
      total: d.tests_quantity ?? 0,
      detailsUrl: d.details_url ?? `https://developer.mozilla.org/en-US/observatory/analyze?host=${host}`,
    });
  } catch {
    return Response.json({ error: "Could not reach Mozilla Observatory." }, { status: 502 });
  }
}
