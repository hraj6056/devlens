"use client";

import { useMemo } from "react";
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
import type { ComponentNode, NodeKind } from "../types";

const NODE_W = 184;
const NODE_H = 60;
const GAP_X = 36;
const GAP_Y = 84;

// Kind → accent color (CSS var) for the node's rail + tag.
const KIND_COLOR: Record<NodeKind, string> = {
  page: "var(--accent)",
  component: "var(--good)",
  hook: "var(--warn)",
  store: "var(--accent-dim)",
  service: "var(--good)",
  type: "var(--mutedfg)",
};

type FlowData = { label: string; kind: NodeKind; description: string };

function KindNode({ data }: NodeProps<Node<FlowData>>) {
  const color = KIND_COLOR[data.kind];
  return (
    <div
      className="bg-card border-line text-ink flex h-[60px] w-[184px] flex-col justify-center gap-1 rounded-lg border px-3 shadow-sm"
      style={{ borderLeft: `3px solid ${color}` }}
      title={data.description}
    >
      <Handle type="target" position={Position.Top} className="!bg-line !border-0" />
      <p className="truncate font-mono text-xs font-semibold">{data.label}</p>
      <span className="font-mono text-[10px] tracking-wider uppercase" style={{ color }}>
        {data.kind}
      </span>
      <Handle type="source" position={Position.Bottom} className="!bg-line !border-0" />
    </div>
  );
}

const nodeTypes = { kind: KindNode };

/**
 * Lay out the component tree as a top-down DAG: edges run from a node to each
 * thing it `dependsOn`. Depth = longest path from a root (a node with no
 * incoming edge), so children always sit below their parents. Rows are centered.
 */
// devlens-disable thread-offload — bounded: runs once on graph mount over the component tree (dozens of nodes).
function layout(tree: ComponentNode[]): { nodes: Node<FlowData>[]; edges: Edge[] } {
  const names = new Set(tree.map((n) => n.name));
  const byName = new Map(tree.map((n) => [n.name, n]));

  const edges: Edge[] = [];
  const indegree = new Map<string, number>(tree.map((n) => [n.name, 0]));
  for (const node of tree) {
    for (const dep of node.dependsOn) {
      if (!names.has(dep) || dep === node.name) continue;
      edges.push({
        id: `${node.name}->${dep}`,
        source: node.name,
        target: dep,
        animated: true,
        style: { stroke: "var(--line)" },
      });
      indegree.set(dep, (indegree.get(dep) ?? 0) + 1);
    }
  }

  // Longest-path depth from roots, cycle-guarded.
  const depth = new Map<string, number>();
  const visiting = new Set<string>();
  function depthOf(name: string): number {
    if (depth.has(name)) return depth.get(name)!;
    if (visiting.has(name)) return 0; // break cycle
    visiting.add(name);
    const node = byName.get(name)!;
    const parentDepths = tree
      .filter((n) => n.dependsOn.includes(name) && names.has(n.name) && n.name !== name)
      .map((n) => depthOf(n.name) + 1);
    void node;
    const d = parentDepths.length ? Math.max(...parentDepths) : 0;
    visiting.delete(name);
    depth.set(name, d);
    return d;
  }
  for (const node of tree) depthOf(node.name);

  // Group by depth, center each row.
  const rows = new Map<number, ComponentNode[]>();
  for (const node of tree) {
    const d = depth.get(node.name) ?? 0;
    (rows.get(d) ?? rows.set(d, []).get(d)!).push(node);
  }
  const maxRow = Math.max(...[...rows.values()].map((r) => r.length), 1);
  const rowWidth = maxRow * (NODE_W + GAP_X);

  const nodes: Node<FlowData>[] = [];
  for (const [d, rowNodes] of rows) {
    const offset = (rowWidth - rowNodes.length * (NODE_W + GAP_X)) / 2;
    rowNodes.forEach((node, i) => {
      nodes.push({
        id: node.name,
        type: "kind",
        position: { x: offset + i * (NODE_W + GAP_X), y: d * (NODE_H + GAP_Y) },
        data: { label: node.name, kind: node.kind, description: node.description },
      });
    });
  }
  return { nodes, edges };
}

export function ArchitectureGraph({ tree }: { tree: ComponentNode[] }) {
  const { resolvedTheme } = useTheme();
  const { nodes, edges } = useMemo(() => layout(tree), [tree]);

  return (
    <div className="border-line bg-canvas h-[460px] w-full overflow-hidden rounded-lg border">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        colorMode={resolvedTheme === "light" ? "light" : "dark"}
        fitView
        fitViewOptions={{ padding: 0.2 }}
        proOptions={{ hideAttribution: true }}
        minZoom={0.2}
        nodesConnectable={false}
        edgesFocusable={false}
      >
        <Background variant={BackgroundVariant.Dots} gap={20} size={1} color="var(--line-soft)" />
        <Controls showInteractive={false} />
      </ReactFlow>
    </div>
  );
}
