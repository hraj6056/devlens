import { analyzeDesignSystem } from "@/src/features/design-system/analyze";
import { applyFixes } from "@/src/features/design-system/lib/fix";
import type { Fix } from "@/src/features/design-system/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let body: { write?: boolean } = {};
  try {
    body = await request.json();
  } catch {
    /* empty body → dry-run */
  }
  const write = body.write === true;

  // Writing source is only safe locally / self-hosted — never on the hosted demo.
  if (write && process.env.VERCEL) {
    return Response.json(
      { error: "Applying fixes (write) is disabled on the hosted demo. Run DevLens locally to apply." },
      { status: 403 },
    );
  }

  const report = analyzeDesignSystem(process.cwd());
  const items = report.drift.replace
    .filter((f): f is typeof f & { fix: Fix } => Boolean(f.fix))
    .map((f) => ({ ...f, fix: f.fix }));

  const applied = applyFixes(process.cwd(), items, { write });
  return Response.json({ wrote: write, count: applied.length, applied });
}
