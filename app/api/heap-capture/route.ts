import chromium from "@sparticuz/chromium";
import puppeteer from "puppeteer-core";
import { z } from "zod";
import { analyzeSnapshot, isHeapSnapshot } from "@/src/features/memory/analyzer";
import { auditUrlSchema } from "@/src/features/audit/schema";

// Launching headless Chromium needs the Node runtime (not Edge) and time.
export const runtime = "nodejs";
export const maxDuration = 60; // seconds — raise on Vercel Pro if heavy sites time out
export const dynamic = "force-dynamic";

const bodySchema = z.object({ url: auditUrlSchema });

// On Vercel/Lambda use @sparticuz/chromium's bundled binary; locally use an
// installed Chrome via puppeteer-core's channel resolution.
async function launch() {
  const onLambda = !!process.env.VERCEL || !!process.env.AWS_LAMBDA_FUNCTION_NAME;
  if (onLambda) {
    return puppeteer.launch({
      args: chromium.args,
      executablePath: await chromium.executablePath(),
      headless: true,
    });
  }
  return puppeteer.launch({ channel: "chrome", headless: true });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    // SSRF guard: auditUrlSchema rejects localhost/private/metadata hosts.
    return Response.json({ error: parsed.error.issues[0]?.message ?? "Invalid URL." }, { status: 400 });
  }
  const url = parsed.data.url;

  let browser: Awaited<ReturnType<typeof launch>> | null = null;
  try {
    browser = await launch();
    const page = await browser.newPage();
    await page.goto(url, { waitUntil: "networkidle0", timeout: 30_000 });

    const client = await page.createCDPSession();
    const chunks: string[] = [];
    client.on("HeapProfiler.addHeapSnapshotChunk", (e: { chunk: string }) => chunks.push(e.chunk));
    await client.send("HeapProfiler.takeHeapSnapshot", { reportProgress: false });

    const json: unknown = JSON.parse(chunks.join(""));
    if (!isHeapSnapshot(json)) {
      return Response.json({ error: "Captured snapshot was not in the expected format." }, { status: 502 });
    }
    // Analyze server-side and return the small report (not the multi-MB snapshot).
    return Response.json({ report: analyzeSnapshot(json), capturedUrl: url });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Heap capture failed.";
    return Response.json({ error: `Capture failed: ${message}` }, { status: 502 });
  } finally {
    await browser?.close().catch(() => {});
  }
}
