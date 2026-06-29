## 🤖 DevLens AI remediation

1 insight(s) with grounded, paste-able fixes from `devlens analyze --explain`.

### `XR-01` 🧵 MAIN-THREAD OFF-LOAD — `features/leak-demo/garbage.ts:32`

**Why:** The `badMatrixMultiply` function performs a CPU-intensive O(n^2) calculation using nested loops. Since it doesn't interact with the DOM, executing it on the main thread will block rendering and user interaction, leading to a janky user experience. Moving this function to a Web Worker offloads the computation to a separate thread, keeping the main thread free and responsive.

**Fix — drop-in replacement:**

```tsx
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

// To fix this, you would typically move the badMatrixMultiply function
// into a separate worker file and use a library like Comlink to expose it.
// Below is an example of how the worker file might look (e.g., worker.ts):

/*
// features/leak-demo/worker.ts
import * as Comlink from 'comlink';

function badMatrixMultiply(a: number[], b: number[]): number[] {
  const out: number[] = [];
  for (const x of a) {
    for (const y of b) {
      out.push(x * y);
    }
  }
  return out;
}

Comlink.expose({ badMatrixMultiply });
*/

// And then in features/leak-demo/garbage.ts, you would import and use the worker:
/*
import * as Comlink from 'comlink';

// ... inside your component or function where badMatrixMultiply is called

async function calculateMatrixProduct() {
  const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
  const workerApi = Comlink.wrap<{ badMatrixMultiply: typeof badMatrixMultiply }>(worker);
  const result = await workerApi.badMatrixMultiply([1, 2, 3], [4, 5, 6]);
  console.log(result);
  worker.terminate(); // Don't forget to terminate the worker when done
}

// Call calculateMatrixProduct() instead of badMatrixMultiply() directly
// calculateMatrixProduct();
*/
```

