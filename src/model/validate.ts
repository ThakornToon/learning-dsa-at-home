import type { Edge, Node } from "@xyflow/react";
import type { DsaNodeData, NodeTypeDef } from "./types";

export interface ConnectionAttempt {
  source: string | null;
  sourceHandle?: string | null;
  target: string | null;
  targetHandle?: string | null;
}

export interface ValidationResult {
  ok: boolean;
  reason?: string;
}

/** Count edges already leaving a specific source port. */
export function outgoingCount(
  edges: Edge[],
  source: string,
  sourceHandle: string | null | undefined,
): number {
  return edges.filter(
    (e) => e.source === source && (e.sourceHandle ?? null) === (sourceHandle ?? null),
  ).length;
}

/**
 * Decide whether a proposed connection is allowed:
 *  - no self-loops
 *  - source port must exist and not exceed its `max`
 *  - no duplicate edge on the same source port to the same target
 */
export function canConnect(
  nodeTypes: Record<string, NodeTypeDef>,
  nodes: Node<DsaNodeData>[],
  edges: Edge[],
  conn: ConnectionAttempt,
): ValidationResult {
  if (!conn.source || !conn.target) return { ok: false, reason: "Missing endpoint" };
  if (conn.source === conn.target) return { ok: false, reason: "Cannot connect a node to itself" };

  const sourceNode = nodes.find((n) => n.id === conn.source);
  if (!sourceNode) return { ok: false, reason: "Source node not found" };

  const nodeType = nodeTypes[sourceNode.data.typeId];
  const port = nodeType?.ports.find((p) => p.name === conn.sourceHandle);
  if (!port) return { ok: false, reason: "Unknown source port" };

  const duplicate = edges.some(
    (e) =>
      e.source === conn.source &&
      (e.sourceHandle ?? null) === (conn.sourceHandle ?? null) &&
      e.target === conn.target,
  );
  if (duplicate) return { ok: false, reason: "This connection already exists" };

  if (port.max !== null) {
    const used = outgoingCount(edges, conn.source, conn.sourceHandle);
    if (used >= port.max) {
      return { ok: false, reason: `Port "${port.name}" allows at most ${port.max} connection(s)` };
    }
  }

  return { ok: true };
}
