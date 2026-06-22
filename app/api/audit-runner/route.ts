import { runRuntimeAudit } from "@devlens/core";
import { z } from "zod";
import { auditUrlSchema } from "@/src/features/audit/schema";

// Headless Chromium needs the Node runtime (not Edge) and time.
export const runtime = "nodejs";
export const maxDuration = 60;
export const dynamic = "force-dynamic";

const bodySchema = z.object({ url: auditUrlSchema });

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    // SSRF guard — auditUrlSchema rejects localhost/private/metadata hosts.
    return Response.json({ error: parsed.error.issues[0]?.message ?? "Invalid URL." }, { status: 400 });
  }

  try {
    const payload = await runRuntimeAudit(parsed.data.url);
    return Response.json(payload);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Runtime audit failed.";
    return Response.json({ error: `Runtime audit failed: ${message}` }, { status: 502 });
  }
}
