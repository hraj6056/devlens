// ⚠️ GARBAGE — deliberately bad code to prove DevLens detection. NOT real app logic.

/** Module-scope store that is never freed → grows on every call → a genuine memory leak. */
const leakedChunks: number[][] = [];

/**
 * One leaky interaction: retains ~400 KB, blocks the main thread ~120 ms, and fires a
 * synchronous XHR. Exercises all three live detectors at once (heap climb, long task, sync XHR).
 */
export function leakStep(): number {
  // 1) Memory leak — ~400 KB pushed to a never-cleared module array.
  leakedChunks.push(new Array(50_000).fill(Math.random()));
  // 2) Long task — busy-wait blocks the main thread well past the 50 ms long-task threshold.
  const start = performance.now();
  while (performance.now() - start < 120) {
    // burn the main thread
  }
  // 3) Synchronous XHR — the classic paint-blocking network call.
  try {
    const xhr = new XMLHttpRequest();
    xhr.open("GET", `/?_leakprobe=${leakedChunks.length}`, false);
    xhr.send();
  } catch {
    // ignore — the probe URL may 404; the sync call still blocks
  }
  // Touch the O(n²) helper so it isn't tree-shaken (and so the static analyzer sees a caller).
  badMatrixMultiply([1, 2, 3], [4, 5, 6]);
  return leakedChunks.length;
}

/** O(n²) nested loops, no DOM/JSX → DevLens `analyze` flags this as a thread-offload candidate. */
export function badMatrixMultiply(a: number[], b: number[]): number[] {
  const out: number[] = [];
  for (const x of a) {
    for (const y of b) {
      out.push(x * y);
    }
  }
  return out;
}
