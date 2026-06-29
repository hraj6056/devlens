import { NextResponse } from "next/server";
import { getRun, start } from "workflow/api";
import { runAuditWorkflow } from "@/src/features/audit/workflow/audit-workflow";

/**
 * PROTOTYPE durable-audit trigger + status.
 *   POST { url }      → starts the workflow, returns { runId }
 *   GET  ?runId=...   → { status, result? } for UI polling
 * SSRF note: a real endpoint must validate `url` via auditUrlSchema; this does a coarse
 * https check only.
 */
export async function POST(request: Request) {
  let url: unknown;
  try {
    ({ url } = await request.json());
  } catch {
    return NextResponse.json({ error: "invalid JSON body" }, { status: 400 });
  }
  if (typeof url !== "string" || !/^https:\/\//.test(url)) {
    return NextResponse.json({ error: "https url required" }, { status: 400 });
  }
  const run = await start(runAuditWorkflow, [url]);
  return NextResponse.json({ runId: run.runId });
}

export async function GET(request: Request) {
  const runId = new URL(request.url).searchParams.get("runId");
  if (!runId) return NextResponse.json({ error: "runId required" }, { status: 400 });
  try {
    const run = getRun(runId);
    const status = await run.status;
    const result = status === "completed" ? await run.returnValue : undefined;
    return NextResponse.json({ status, result });
  } catch {
    return NextResponse.json({ error: "run not found" }, { status: 404 });
  }
}
