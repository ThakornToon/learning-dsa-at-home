import type { Edge, Node } from "@xyflow/react";
import type { DsaNodeData } from "../model/types";

export type NodeVizState = "current" | "visited" | "frontier" | "unvisited";
export type EdgeVizState = "tree" | "candidate" | "rejected";

/** Highlight for one cell of a dynamic-programming table. */
export type DpCellState = "active" | "dep" | "path" | "pivot";

export interface DpCell {
  text: string;
  state?: DpCellState;
}

/** A dynamic-programming grid rendered alongside the canvas during playback. */
export interface DpTable {
  caption?: string;
  cornerLabel?: string; // top-left header cell
  colHeaders: string[];
  rowHeaders: string[];
  rows: DpCell[][]; // rows[r][c] aligns with rowHeaders[r] / colHeaders[c]
}

/** A node in a structural animation (the algorithm builds/rewires its own graph). */
export interface StepGraphNode {
  id: string;
  value: number | string;
  label?: string;
  x: number;
  y: number;
  typeId?: string;
  values?: Record<string, unknown>;
}
export interface StepGraphEdge {
  id: string;
  source: string;
  target: string;
  sourceHandle?: string; // "left" | "right" | "child"
  label?: string;
}
/** A whole graph snapshot rendered on the canvas for this step (BST insert, rotations…). */
export interface StepGraph {
  nodes: StepGraphNode[];
  edges: StepGraphEdge[];
}

/**
 * Approximate rendered size of a structural node (a TreeNode drawn by the canvas).
 * Used wherever a StepGraph must be framed without measuring the DOM (GIF export).
 */
export const STRUCT_NODE_W = 130;
export const STRUCT_NODE_H = 70;

/** One frame of an algorithm animation — a full snapshot of node states. */
export interface AlgoStep {
  states: Record<string, NodeVizState>;
  activeEdgeId: string | null;
  note: string;
  frontier: string[]; // queue/stack contents, as labels
  frontierLabel: string; // "Queue" | "Stack" | "Output" | "PQ" | ""
  valueOverrides?: Record<string, string>; // node id → value to display (sorting swaps)
  badges?: Record<string, string>; // node id → corner badge (e.g. Dijkstra distance)
  edgeStates?: Record<string, EdgeVizState>; // edge id → colour (MST)
  table?: DpTable; // dynamic-programming grid for this step
  graph?: StepGraph; // structural snapshot — when set, the canvas renders THIS, not the doc
  inputNeeded?: boolean; // the canvas lacks suitable input — the UI offers the matching example
}

export type RFNode = Node<DsaNodeData>;

export interface AlgoDef {
  id: string;
  label: string;
  /** Optional heading the algorithm is grouped under in the Animate menu. */
  group?: string;
  /** Time complexity of this implementation, shown next to the name in the playback bar. */
  complexity?: string;
  /** Name of the EXAMPLES document that suits this algorithm (offered when input is missing). */
  example?: string;
  /** When true, the algorithm needs a second node: the user picks it by clicking. */
  needsGoal?: boolean;
  run: (nodes: RFNode[], edges: Edge[], startId: string, goalId?: string) => AlgoStep[];
}
