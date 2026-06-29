// ⚠️ GARBAGE — deliberately bad code to prove DevLens detection. NOT real app logic.

/** Module-scope stores that are never freed → grow on every call → genuine memory leaks. */
const leakedChunks: number[][] = [];
const leakedCache = new Map<number, number[]>();
const leakedListeners: Array<() => void> = [];

/**
 * One leaky interaction: retains memory three ways, blocks the main thread ~120 ms, and
 * fires two synchronous XHRs. Exercises every live detector at once.
 */
export function leakStep(): number {
  // 1) Array leak — ~400 KB pushed to a never-cleared module array.
  leakedChunks.push(new Array(50_000).fill(Math.random()));
  // 2) Map leak — unbounded cache keyed by an ever-growing index.
  leakedCache.set(leakedChunks.length, new Array(10_000).fill(0));
  // 3) Listener leak — a new window listener every step, never removed (retains its closure).
  if (typeof window !== "undefined") {
    const handler = () => leakedChunks.length;
    window.addEventListener("resize", handler);
    leakedListeners.push(handler);
  }
  // 4) Long task — busy-wait blocks the main thread past the 50 ms long-task threshold.
  const start = performance.now();
  while (performance.now() - start < 120) {
    // burn the main thread
  }
  // 5) Two synchronous XHRs — classic paint-blocking network calls.
  for (let i = 0; i < 2; i++) {
    try {
      const xhr = new XMLHttpRequest();
      xhr.open("GET", `/?_leakprobe=${leakedChunks.length}-${i}`, false);
      xhr.send();
    } catch {
      // probe URL may 404; the sync call still blocks
    }
  }
  // Touch the O(n²)/O(n³) helpers so they aren't tree-shaken (and the analyzer sees callers).
  bubbleSortInPlace([3, 1, 2]);
  cartesianProduct([1, 2], [3, 4], [5, 6]);
  findDuplicatesNaive([1, 2, 2, 3]);
  return leakedChunks.length;
}

/** O(n²) in-place bubble sort, nested loops, no DOM → thread-offload candidate. */
export function bubbleSortInPlace(arr: number[]): number[] {
  for (let i = 0; i < arr.length; i++) {
    for (let j = 0; j < arr.length - i - 1; j++) {
      if (arr[j] > arr[j + 1]) {
        const tmp = arr[j];
        arr[j] = arr[j + 1];
        arr[j + 1] = tmp;
      }
    }
  }
  return arr;
}

/** O(n³) triple-nested Cartesian product → thread-offload candidate. */
export function cartesianProduct(a: number[], b: number[], c: number[]): number[][] {
  const out: number[][] = [];
  for (const x of a) {
    for (const y of b) {
      for (const z of c) {
        out.push([x, y, z]);
      }
    }
  }
  return out;
}

/** O(n²) naive duplicate finder, nested loops → thread-offload candidate. */
export function findDuplicatesNaive(arr: number[]): number[] {
  const dups: number[] = [];
  for (let i = 0; i < arr.length; i++) {
    for (let j = i + 1; j < arr.length; j++) {
      if (arr[i] === arr[j]) dups.push(arr[i]);
    }
  }
  return dups;
}
