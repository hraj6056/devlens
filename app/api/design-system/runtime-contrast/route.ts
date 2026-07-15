import { z } from "zod";
import { auditUrlSchema } from "@/src/features/audit/schema";
import { runtimeContrast } from "@/src/features/design-system/runtime";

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
    return Response.json({ error: parsed.error.issues[0]?.message ?? "Invalid URL." }, { status: 400 });
  }

  const result = await runtimeContrast(parsed.data.url);
  if (!result.ok) {
    return Response.json({ error: `Runtime contrast failed: ${result.error}` }, { status: 502 });
  }
  return Response.json(result);
}
