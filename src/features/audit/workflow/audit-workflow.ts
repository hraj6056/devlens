import { runRuntimeAudit } from "@devlens/core";
import type { RuntimeAuditPayload } from "@devlens/schema/runtime";

/**
 * PROTOTYPE — durable on-demand audit (Vercel Workflow SDK, `workflow` pkg).
 *
 * Why: Studio is read-only today (it only renders committed ledgers). This is the missing
 * backend that would let the UI *trigger* an audit and stream live status — each phase a
 * retryable, observable, resumable `"use step"`. The browser work runs on the existing
 * @sparticuz/chromium runtime (same path as /api/audit-runner), so this is real, not stubbed.
 *
 * Not yet wired into the UI — it's a shape proof. Enabling durability needs `withWorkflow`
 * in next.config (added) + a deploy; without it the directives are inert and this just runs
 * as plain async functions. See ai/roadmap.md "Interactive audit (Workflow SDK)".
 */
export async function runAuditWorkflow(url: string) {
  "use workflow";
  const runtime = await auditStep(url);
  return summarizeStep(runtime);
}

/** Step 1 — the heavy headless audit (coverage + a11y + heap). Retryable in isolation. */
async function auditStep(url: string): Promise<RuntimeAuditPayload> {
  "use step";
  return runRuntimeAudit(url);
}

/** Step 2 — reduce the raw payload to the headline numbers the UI shows. */
async function summarizeStep(runtime: RuntimeAuditPayload) {
  "use step";
  return {
    url: runtime.url,
    unusedKB: Math.round(runtime.totalUnusedBytes / 1024),
    a11yViolations: runtime.accessibility.violations.length,
    heapMB: Math.round(runtime.heap.jsHeapUsed / 1024 / 1024),
    memoryHotspots: runtime.memoryHotspots?.length ?? 0,
  };
}
