import dagre from "@dagrejs/dagre";
import type { Edge, Node } from "@xyflow/react";
import type { DsaNodeData } from "../model/types";

const DEFAULT_W = 150;
const DEFAULT_H = 70;

export type LayoutDirection = "TB" | "LR";

/**
 * Compute tidy positions for the given nodes/edges using dagre.
 * Returns a map of nodeId -> { x, y } (top-left corner, as React Flow expects).
 */
export function layoutedPositions(
  nodes: Node<DsaNodeData>[],
  edges: Edge[],
  direction: LayoutDirection = "TB",
): Map<string, { x: number; y: number }> {
  const g = new dagre.graphlib.Graph();
  g.setDefaultEdgeLabel(() => ({}));
  g.setGraph({ rankdir: direction, nodesep: 60, ranksep: 90 });

  const size = (n: Node<DsaNodeData>) => ({
    width: n.measured?.width ?? DEFAULT_W,
    height: n.measured?.height ?? DEFAULT_H,
  });

  nodes.forEach((n) => g.setNode(n.id, size(n)));
  edges.forEach((e) => {
    if (e.source && e.target) g.setEdge(e.source, e.target);
  });

  dagre.layout(g);

  const result = new Map<string, { x: number; y: number }>();
  nodes.forEach((n) => {
    const p = g.node(n.id);
    if (!p) return;
    const { width, height } = size(n);
    // dagre gives center coordinates; React Flow positions by top-left.
    result.set(n.id, { x: p.x - width / 2, y: p.y - height / 2 });
  });
  return result;
}
