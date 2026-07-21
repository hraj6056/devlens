"use client";

import { useMemo, useState } from "react";
import { useTheme } from "next-themes";
import {
  Background,
  BackgroundVariant,
  Controls,
  Handle,
  Position,
  ReactFlow,
  type Edge,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import type { DiagramGraph, DiagramNode, DiagramNodeKind } from "../types";

const NODE_W = 190;
const NODE_H = 64;
const GAP_X = 40;
const GAP_Y = 90;

const KIND_COLOR: Record<DiagramNodeKind, string> = {
  client: "var(--accent)",
  gateway: "var(--warn)",
  loadBalancer: "var(--warn)",
  server: "var(--good)",
  service: "var(--good)",
  queue: "var(--accent-dim)",
  cache: "var(--accent-dim)",
  database: "var(--mutedfg)",
  external: "var(--faint)",
};

type FlowData = { node: DiagramNode };

function KindNode({ data }: NodeProps<Node<FlowData>>) {
  const { node } = data;
  const color = KIND_COLOR[node.kind] ?? "var(--faint)";
  return (
    <div
      className="bg-card border-line text-ink flex h-[64px] w-[190px] flex-col justify-center gap-1 rounded-lg border px-3 shadow-sm"
      style={{ borderLeft: `3px solid ${color}` }}
      title={node.description}
    >
      <Handle type="target" position={Position.Top} className="!bg-line !border-0" />
      <p className="truncate text-xs font-semibold">{node.label}</p>
      <span className="font-mono text-[10px] tracking-wider uppercase" style={{ color }}>
        {node.kind}
      </span>
      <Handle type="source" position={Position.Bottom} className="!bg-line !border-0" />
    </div>
  );
}

const nodeTypes = { kind: KindNode };

/** Longest-path depth layout: children sit below parents, rows centered. */
function layout(graph: DiagramGraph): { nodes: Node<FlowData>[]; edges: Edge[] } {
  const ids = new Set(graph.nodes.map((n) => n.id));

  // Predecessor map (valid edges only).
  const preds = new Map<string, string[]>();
  graph.nodes.forEach((n) => preds.set(n.id, []));
  for (const e of graph.edges) {
    if (ids.has(e.source) && ids.has(e.target)) preds.get(e.target)!.push(e.source);
  }

  // Depth = longest path from a root, computed cycle-safe: memoized DFS over predecessors
  // with a recursion-stack guard so back-edges (cycles) contribute 0 instead of inflating depth.
  const depth = new Map<string, number>();
  const stack = new Set<string>();
  const depthOf = (id: string): number => {
    const cached = depth.get(id);
    if (cached !== undefined) return cached;
    if (stack.has(id)) return 0; // back-edge — break the cycle
    stack.add(id);
    let d = 0;
    for (const p of preds.get(id) ?? []) d = Math.max(d, depthOf(p) + 1);
    stack.delete(id);
    depth.set(id, d);
    return d;
  };
  graph.nodes.forEach((n) => depthOf(n.id));

  const rows = new Map<number, string[]>();
  graph.nodes.forEach((n) => {
    const d = depth.get(n.id) ?? 0;
    (rows.get(d) ?? rows.set(d, []).get(d)!).push(n.id);
  });

  const pos = new Map<string, { x: number; y: number }>();
  for (const [d, rowIds] of rows) {
    const width = rowIds.length * NODE_W + (rowIds.length - 1) * GAP_X;
    rowIds.forEach((id, i) => {
      pos.set(id, { x: i * (NODE_W + GAP_X) - width / 2, y: d * (NODE_H + GAP_Y) });
    });
  }

  const nodes: Node<FlowData>[] = graph.nodes.map((n) => ({
    id: n.id,
    type: "kind",
    position: pos.get(n.id) ?? { x: 0, y: 0 },
    data: { node: n },
  }));
  const edges: Edge[] = graph.edges
    .filter((e) => ids.has(e.source) && ids.has(e.target))
    .map((e, i) => ({
      id: `e${i}`,
      source: e.source,
      target: e.target,
      label: e.label,
      animated: e.animated,
      style: { stroke: "var(--color-line)" },
    }));
  return { nodes, edges };
}

export function DiagramGraph({ graph }: { graph: DiagramGraph }) {
  const { resolvedTheme } = useTheme();
  const { nodes, edges } = useMemo(() => layout(graph), [graph]);
  const [selected, setSelected] = useState<DiagramNode | null>(null);

  return (
    <div className="border-line mt-4 grid gap-4 rounded-lg border lg:grid-cols-[1fr_260px]">
      <div className="h-[520px] w-full overflow-hidden">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          colorMode={resolvedTheme === "light" ? "light" : "dark"}
          fitView
          fitViewOptions={{ padding: 0.2 }}
          minZoom={0.1}
          nodesConnectable={false}
          edgesFocusable={false}
          proOptions={{ hideAttribution: true }}
          onNodeClick={(_, n) => setSelected((n.data as FlowData).node)}
        >
          <Background variant={BackgroundVariant.Dots} gap={16} size={1} color="var(--color-line-soft)" />
          <Controls showInteractive={false} />
        </ReactFlow>
      </div>
      <aside className="border-line border-t p-4 lg:border-t-0 lg:border-l">
        {selected ? (
          <div>
            <span
              className="font-mono text-[10px] tracking-wider uppercase"
              style={{ color: KIND_COLOR[selected.kind] }}
            >
              {selected.kind}
            </span>
            <h3 className="text-ink mt-1 font-semibold">{selected.label}</h3>
            <p className="text-muted mt-2 text-sm leading-6">{selected.description}</p>
            {selected.tech.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {selected.tech.map((t) => (
                  <span
                    key={t}
                    className="border-line text-faint rounded border px-1.5 py-0.5 font-mono text-[10px]"
                  >
                    {t}
                  </span>
                ))}
              </div>
            )}
          </div>
        ) : (
          <p className="text-faint text-sm">Click a node to inspect its role and tech.</p>
        )}
      </aside>
    </div>
  );
}
