import { NextResponse } from "next/server";
import { start } from "workflow/api";
import { runAuditWorkflow } from "@/src/features/audit/workflow/audit-workflow";

/**
 * PROTOTYPE trigger for the durable audit workflow. POST { url } → starts the workflow and
 * returns its handle; the SDK runs the steps durably (retry/observe/resume). SSRF note: a
 * real endpoint must validate `url` through the existing auditUrlSchema before auditing —
 * this prototype only does a coarse https check.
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
  return NextResponse.json({ message: "audit workflow started", run });
}
