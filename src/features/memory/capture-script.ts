/**
 * Generate a local Puppeteer script that captures a .heapsnapshot for any URL —
 * the offline alternative to the /api/heap-capture backend (run it on your own
 * machine, then upload the file).
 */
export function buildCaptureScript(url: string): string {
  const target = url.trim() || "https://example.com";
  return `// devlens-heap-capture.mjs
// 1) npm i -D puppeteer
// 2) node devlens-heap-capture.mjs
// 3) upload the generated snapshot.heapsnapshot to DevLens
import { writeFileSync } from "node:fs";
import puppeteer from "puppeteer";

const URL = "${target}";

const browser = await puppeteer.launch({ headless: "new" });
const page = await browser.newPage();
await page.goto(URL, { waitUntil: "networkidle0", timeout: 60000 });

// Interact here to reach the state you want to profile (navigate, open modals…),
// then capture the heap:
const client = await page.createCDPSession();
const chunks = [];
client.on("HeapProfiler.addHeapSnapshotChunk", (e) => chunks.push(e.chunk));
await client.send("HeapProfiler.takeHeapSnapshot", { reportProgress: false });

writeFileSync("snapshot.heapsnapshot", chunks.join(""));
await browser.close();
console.log("Wrote snapshot.heapsnapshot — upload it to DevLens.");
`;
}
