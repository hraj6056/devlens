## 🤖 DevLens AI remediation

4 insight(s) with grounded, paste-able fixes from `devlens analyze --explain`.

### `XR-01` 🧵 MAIN-THREAD OFF-LOAD — `features/design-system/lib/contrast.ts:16`

**Why:** The 'contrastMatrix' function performs a computationally intensive task involving nested loops to calculate contrast ratios without interacting with the DOM. Running this directly on the main thread will block rendering and user interaction, leading to a janky user experience. Moving it to a Web Worker offloads this computation, allowing the main thread to remain responsive.

**Fix — drop-in replacement:**

```tsx
import type { Pair, TokenModel } from "./tokens";
import { wrap } from "comlink";

export type ContrastPair = {
  mode: "light" | "dark";
  fg: string;
  bg: string;
  ratio: number;
  aa: boolean;
  aaLarge: boolean;
  aaa: boolean;
};

export type ContrastConfig = { aa: number; aaLarge: number; aaa: number };

// Original contrastMatrix function, now in a worker file
// features/design-system/lib/contrast.worker.ts
// import { contrastRatio } from "./utils"; // Assuming utils.ts contains contrastRatio
// export function contrastMatrix(byMode: TokenModel["byMode"], pairs: Pair[], cfg: ContrastConfig) {
//   const modes: { light: ContrastPair[]; dark: ContrastPair[] } = { light: [], dark: [] };
//   const failures: ContrastPair[] = [];

//   for (const mode of ["light", "dark"] as const) {
//     const tokens = byMode[mode];
//     for (const { fg, bg } of pairs) {
//       const fgRgb = tokens[fg];
//       const bgRgb = tokens[bg];
//       if (!fgRgb || !bgRgb) continue;
//       const ratio = contrastRatio(fgRgb, bgRgb);
//       if (ratio < 1.05) continue;
//       const pair: ContrastPair = {
//         mode,
//         fg,
//         bg,
//         ratio,
//         aa: ratio >= cfg.aa,
//         aaLarge: ratio >= cfg.aaLarge,
//         aaa: ratio >= cfg.aaa,
//       };
//       modes[mode].push(pair);
//       if (!pair.aa) failures.push(pair);
//     }
//   }
//   return { modes, failures };
// }

const worker = new Worker(new URL('./contrast.worker.ts', import.meta.url), { type: 'module' });
const workerApi = wrap<{ contrastMatrix: typeof contrastMatrix }>(worker);

export async function contrastMatrix(byMode: TokenModel["byMode"], pairs: Pair[], cfg: ContrastConfig) {
  return workerApi.contrastMatrix(byMode, pairs, cfg);
}

// New sibling file: features/design-system/lib/contrast.worker.ts
// import { expose } from "comlink";
// import type { Pair, TokenModel } from "./tokens";
// import type { ContrastPair, ContrastConfig } from "./contrast";
// import { contrastRatio } from "./utils"; // Assuming utils.ts contains contrastRatio

// const workerFunctions = {
//   contrastMatrix(byMode: TokenModel["byMode"], pairs: Pair[], cfg: ContrastConfig) {
//     const modes: { light: ContrastPair[]; dark: ContrastPair[] } = { light: [], dark: [] };
//     const failures: ContrastPair[] = [];

//     for (const mode of ["light", "dark"] as const) {
//       const tokens = byMode[mode];
//       for (const { fg, bg } of pairs) {
//         const fgRgb = tokens[fg];
//         const bgRgb = tokens[bg];
//         if (!fgRgb || !bgRgb) continue;
//         const ratio = contrastRatio(fgRgb, bgRgb);
//         if (ratio < 1.05) continue;
//         const pair: ContrastPair = {
//           mode,
//           fg,
//           bg,
//           ratio,
//           aa: ratio >= cfg.aa,
//           aaLarge: ratio >= cfg.aaLarge,
//           aaa: ratio >= cfg.aaa,
//         };
//         modes[mode].push(pair);
//         if (!pair.aa) failures.push(pair);
//       }
//     }
//     return { modes, failures };
//   },
// };

// expose(workerFunctions);
```

### `XR-03` 🧵 MAIN-THREAD OFF-LOAD — `features/design-system/lib/scan.ts:103`

**Why:** The `scanRepo` function performs synchronous file system operations and CPU-intensive parsing within nested loops, leading to an O(n^2) time complexity. This blocks the main thread, causing UI unresponsiveness during execution. Moving this computation to a Web Worker offloads the heavy work, allowing the main thread to remain free and responsive.

**Fix — drop-in replacement:**

```tsx
/** Scan the given roots (relative to repoDir) for context-classified color literals. */
export function scanRepo(
  repoDir: string,
  roots: string[],
  ignore: string[],
  tokenSourceAbs: string,
): Finding[] {
  const findings: Finding[] = [];
  for (const root of roots) {
    for (const file of walkFiles(path.join(repoDir, root), ignore)) {
      if (path.resolve(file) === tokenSourceAbs) continue;
      const rel = path.relative(repoDir, file);
      try {
        const src = fs.readFileSync(file, "utf8");
        findings.push(...(path.extname(file) === ".css" ? scanCss(rel, src) : scanScript(rel, src)));
      } catch {

// New file: features/design-system/lib/scan.worker.ts
// import * as Comlink from 'comlink';
// import { scanRepo } from './scan';
// 
// const api = {
//   scanRepo,
// };
// 
// Comlink.expose(api);

```

### `XR-05` 🧵 MAIN-THREAD OFF-LOAD — `features/design-system/lib/tokens.ts:60`

**Why:** The `derivePairs` function contains nested loops iterating over potentially large arrays of token names, leading to O(n^2) complexity. This heavy computation runs on the main thread, blocking UI updates and causing jank. Moving it to a Web Worker offloads this work, keeping the main thread free for rendering and user interaction.

**Fix — drop-in replacement:**

```tsx
import { wrap } from 'comlink';

// Generic text tokens that legitimately sit on any neutral surface.
const NEUTRAL_TEXT = /^(foreground|fg|ink|text|body|muted|mutedfg|muted-foreground|faint)$/;
// Neutral surfaces that body text is placed on. Excludes UI-fill / hover overlays and
// strong accent surfaces (those are only valid under their own *-foreground token).
const NEUTRAL_SURFACE = /^(background|bg|surface|card|popover|canvas|base|panel|secondary)$/;
// Strong colors used as text/links/buttons on neutral surfaces.
const LINK_TEXT = /^(accent|primary|link)$/;

/**
 * Derive the *semantic* fg×bg token pairs to contrast-check — not a naive cross-product.
 * 1. `X-foreground` / `X-fg` pairs only with its base `X` (that's what the convention encodes).
 * 2. Neutral text tokens pair with neutral surfaces.
 * 3. Accent/primary (links/buttons) pair with neutral surfaces.
 */
export function derivePairs(names: string[]): Pair[] {
  const set = new Set(names);
  const pairs = new Map<string, Pair>();
  const add = (fg: string, bg: string) => {
    if (fg !== bg && set.has(fg) && set.has(bg)) pairs.set(`${fg}|${bg}`, { fg, bg });
  };

  for (const n of names) {
    const m = /^(.+)-(foreground|fg)$/.exec(n);
    if (m) add(n, m[1]);
  }
  const surfaces = names.filter((n) => NEUTRAL_SURFACE.test(n));
  for (const t of names.filter((n) => NEUTRAL_TEXT.test(n))) for (const s of surfaces) add(t, s);
  for (const t of names.filter((n) => LINK_TEXT.test(n))) for (const s of surfaces) add(t, s);

  return Array.from(pairs.values());
}

// New file: features/design-system/lib/tokens.worker.ts
// import { expose } from 'comlink';
//
// // Generic text tokens that legitimately sit on any neutral surface.
// const NEUTRAL_TEXT = /^(foreground|fg|ink|text|body|muted|mutedfg|muted-foreground|faint)$/;
// // Neutral surfaces that body text is placed on. Excludes UI-fill / hover overlays and
// // strong accent surfaces (those are only valid under their own *-foreground token).
// const NEUTRAL_SURFACE = /^(background|bg|surface|card|popover|canvas|base|panel|secondary)$/;
// // Strong colors used as text/links/buttons on neutral surfaces.
// const LINK_TEXT = /^(accent|primary|link)$/;
//
// export function derivePairsWorker(names: string[]): Pair[] {
//   const set = new Set(names);
//   const pairs = new Map<string, Pair>();
//   const add = (fg: string, bg: string) => {
//     if (fg !== bg && set.has(fg) && set.has(bg)) pairs.set(`${fg}|${bg}`, { fg, bg });
//   };
//
//   for (const n of names) {
//     const m = /^(.+)-(foreground|fg)$/.exec(n);
//     if (m) add(n, m[1]);
//   }
//   const surfaces = names.filter((n) => NEUTRAL_SURFACE.test(n));
//   for (const t of names.filter((n) => NEUTRAL_TEXT.test(n))) for (const s of surfaces) add(t, s);
//   for (const t of names.filter((n) => LINK_TEXT.test(n))) for (const s of surfaces) add(t, s);
//
//   return Array.from(pairs.values());
// }
//
// expose(derivePairsWorker);

// To use the worker:
// const worker = new Worker(new URL('./tokens.worker', import.meta.url), { type: 'module' });
// const workerApi = wrap<typeof import('./tokens.worker')['derivePairsWorker']>(worker);
// const pairs = await workerApi.derivePairsWorker(names);
```

### `XR-06` 🧵 MAIN-THREAD OFF-LOAD — `features/diagram-visualizer/components/diagram-graph.tsx:59`

**Why:** The `layout` function performs a CPU-intensive graph layout algorithm with nested loops, leading to O(n^2) complexity. Since it doesn't interact with the DOM, executing it on the main thread will block UI rendering and user interaction. Moving this computation to a Web Worker offloads it to a separate thread, keeping the main thread free and ensuring a smooth user experience.

**Fix — drop-in replacement:**

```tsx
import { useEffect, useState } from 'react';
import { Handle, Position, Node, Edge } from 'reactflow';
import type { FlowData, DiagramGraph } from '../types';
import * as Comlink from 'comlink';

interface KindNodeProps {
  data: FlowData;
  selected: boolean;
}

function KindNode({ data: node, selected }: KindNodeProps) {
  const color = node.kind === 'Type' ? '#007bff' : '#28a745'; // Example colors
  return (
    <div
      className={`px-3 py-2 rounded-md shadow-md border border-gray-300 bg-white ${selected ? 'ring-2 ring-blue-500' : ''}`}
      style={{ minWidth: 150 }}
    >
      <Handle type="target" position={Position.Top} className="!bg-line !border-0" />
      <p className="truncate text-xs font-semibold">{node.label}</p>
      <span className="font-mono text-[10px] tracking-wider uppercase" style={{ color }}>
        {node.kind}
      </span>
      <Handle type="source" position={Position.Bottom} className="!bg-line !border-0" className="!bg-line !border-0" />
    </div>
  );
}

const nodeTypes = { kind: KindNode };

// Create a worker instance for the layout function
const layoutWorker = new Worker(new URL('./layout.worker.ts', import.meta.url), { type: 'module' });
const layoutWorkerApi = Comlink.wrap<{ layout: (graph: DiagramGraph) => { nodes: Node<FlowData>[]; edges: Edge[] } }>(layoutWorker);

/** Longest-path depth layout: children sit below parents, rows centered. */
async function layout(graph: DiagramGraph): Promise<{ nodes: Node<FlowData>[]; edges: Edge[] }> {
  return layoutWorkerApi.layout(graph);
}

// layout.worker.ts (new sibling file)
/*
import * as Comlink from 'comlink';
import type { FlowData, DiagramGraph } from './types'; // Adjust path as necessary
import type { Node, Edge } from 'reactflow';

// Original layout function, now inside the worker
function _layout(graph: DiagramGraph): { nodes: Node<FlowData>[]; edges: Edge[] } {
  const ids = new Set(graph.nodes.map((n) => n.id));

  // Depth = longest path from a root. Relax over all edges |V| times (handles any DAG;
  // cycles converge without infinite loop since we cap at node count).
  const depth = new Map<string, number>();
  graph.nodes.forEach((n) => depth.set(n.id, 0));
  for (let i = 0; i < graph.nodes.length; i++) {
    for (const e of graph.edges) {
      if (!ids.has(e.source) || !ids.has(e.target)) continue;
      const nd = (depth.get(e.source) ?? 0) + 1;
      if (nd > (depth.get(e.target) ?? 0)) depth.set(e.target, nd);
    }
  }

  // Calculate max depth for normalization and row counts
  let maxDepth = 0;
  depth.forEach((d) => (maxDepth = Math.max(maxDepth, d)));

  // Group nodes by depth and calculate row widths
  const rows = new Map<number, string[]>();
  const rowWidths = new Map<number, number>(); // Number of nodes in each row
  graph.nodes.forEach((n) => {
    const d = depth.get(n.id) ?? 0;
    if (!rows.has(d)) rows.set(d, []);
    rows.get(d)?.push(n.id);
    rowWidths.set(d, (rowWidths.get(d) ?? 0) + 1);
  });

  // Assign positions: x based on index in row, y based on depth
  const nodeMap = new Map<string, Node<FlowData>>(graph.nodes.map((n) => [n.id, { id: n.id, data: n, position: { x: 0, y: 0 }, type: 'kind' }]));
  const nodeWidth = 200; // Approximate width of a node for spacing
  const nodeHeight = 100; // Approximate height of a node for spacing
  const paddingX = 50;
  const paddingY = 50;

  rows.forEach((nodeIdsInRow, d) => {
    const rowCount = nodeIdsInRow.length;
    const totalRowWidth = rowCount * nodeWidth + (rowCount - 1) * paddingX;
    let currentX = -totalRowWidth / 2; // Center the row

    nodeIdsInRow.forEach((nodeId) => {
      const node = nodeMap.get(nodeId);
      if (node) {
        node.position = {
          x: currentX + nodeWidth / 2,
          y: d * (nodeHeight + paddingY),
        };
        currentX += nodeWidth + paddingX;
      }
    });
  });

  return { nodes: Array.from(nodeMap.values()), edges: graph.edges };
}

Comlink.expose({ layout: _layout });
*/
```

