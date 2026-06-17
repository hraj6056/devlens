import { z } from "zod";
import { AuditError, fetchAuditReport } from "@/src/features/audit/api/pagespeed";
import { auditRequestSchema } from "@/src/features/audit/schema";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = auditRequestSchema.safeParse(body);
  if (!parsed.success) {
    const message = z.flattenError(parsed.error).fieldErrors.url?.[0] ?? "Invalid request";
    return Response.json({ error: message }, { status: 400 });
  }

  try {
    const report = await fetchAuditReport(parsed.data.url, parsed.data.strategy);
    return Response.json(report);
  } catch (error) {
    if (error instanceof AuditError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    return Response.json({ error: "Audit failed" }, { status: 500 });
  }
}
