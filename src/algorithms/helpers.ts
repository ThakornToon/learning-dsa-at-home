import type { Edge } from "@xyflow/react";
import type { AlgoStep, NodeVizState, RFNode, StepGraph, StepGraphEdge, StepGraphNode } from "./types";

/** A blank animation step to spread over: `{ ...emptyStep(), states, note }`. */
export function emptyStep(): AlgoStep {
  return { states: {}, note: "", activeEdgeId: null, frontier: [], frontierLabel: "" };
}

/** Single-step "wrong input" result; the playback bar offers to load the matching example. */
export function needInput(note: string): AlgoStep[] {
  return [{ ...emptyStep(), note, inputNeeded: true }];
}

export function labelOf(n: RFNode): string {
  const v = n.data.values;
  if (typeof v.label === "string" && v.label.trim()) return v.label;
  if (v.value !== undefined && v.value !== null && v.value !== "") return String(v.value);
  if (typeof v.char === "string" && v.char.trim()) return v.char;
  if (typeof v.word === "string" && v.word.trim()) return v.word;
  return n.id;
}

/** Adjacency map following edge direction; undirected edges (no arrow) go both ways. */
export function buildAdjacency(edges: Edge[]): Map<string, string[]> {
  const adj = new Map<string, string[]>();
  const add = (a: string, b: string) => {
    if (!adj.has(a)) adj.set(a, []);
    adj.get(a)!.push(b);
  };
  for (const e of edges) {
    add(e.source, e.target);
    if (!e.markerEnd) add(e.target, e.source);
  }
  return adj;
}

export function edgeBetween(edges: Edge[], a: string, b: string): string | null {
  const e = edges.find(
    (x) =>
      (x.source === a && x.target === b) ||
      (!x.markerEnd && x.source === b && x.target === a),
  );
  return e ? e.id : null;
}

export interface Child {
  target: string;
  port: string;
  edgeId: string;
}

/** Ordered children per node (sorted by source-port name, so `left` before `right`). */
export function childrenMap(edges: Edge[]): Map<string, Child[]> {
  const m = new Map<string, Child[]>();
  for (const e of edges) {
    if (!m.has(e.source)) m.set(e.source, []);
    m.get(e.source)!.push({ target: e.target, port: e.sourceHandle ?? "", edgeId: e.id });
  }
  for (const list of m.values()) list.sort((a, b) => a.port.localeCompare(b.port));
  return m;
}

export function arrayFrom(nodes: RFNode[]): { ids: string[]; vals: number[] } {
  const arr = nodes
    .filter((n) => typeof n.data.values.value === "number")
    .sort((a, b) => a.position.x - b.position.x);
  return { ids: arr.map((n) => n.id), vals: arr.map((n) => n.data.values.value as number) };
}

export function sortSnapper(ids: string[]) {
  return (vals: number[], note: string, compare: number[], sorted: Set<number>): AlgoStep => {
    const states: Record<string, NodeVizState> = {};
    const valueOverrides: Record<string, string> = {};
    ids.forEach((id, i) => {
      valueOverrides[id] = String(vals[i]);
      if (sorted.has(i)) states[id] = "visited";
      else if (compare.includes(i)) states[id] = "current";
    });
    return { states, valueOverrides, note, activeEdgeId: null, frontier: [], frontierLabel: "" };
  };
}

export function rangeSet(from: number, to: number): Set<number> {
  const s = new Set<number>();
  for (let i = from; i < to; i++) s.add(i);
  return s;
}

export function weightOf(edge: Edge): number {
  const w = Number(typeof edge.label === "string" ? edge.label : NaN);
  return Number.isFinite(w) ? w : 1;
}

export function weightedAdjacency(edges: Edge[]): Map<string, { to: string; w: number; edgeId: string }[]> {
  const adj = new Map<string, { to: string; w: number; edgeId: string }[]>();
  const add = (a: string, b: string, w: number, edgeId: string) => {
    if (!adj.has(a)) adj.set(a, []);
    adj.get(a)!.push({ to: b, w, edgeId });
  };
  for (const e of edges) {
    const w = weightOf(e);
    add(e.source, e.target, w, e.id);
    add(e.target, e.source, w, e.id);
  }
  return adj;
}

/** Undirected edge list (each edge once, with its id). */
export function undirectedEdges(edges: Edge[]): { a: string; b: string; id: string }[] {
  return edges.map((e) => ({ a: e.source, b: e.target, id: e.id }));
}

export interface TNode {
  id: string;
  val: number | string;
  label?: string;
  left: TNode | null;
  right: TNode | null;
}

/** In-order x, depth-based y — a tidy, non-overlapping binary-tree layout. */
export function layoutTree(roots: TNode[]): Map<string, { x: number; y: number }> {
  const pos = new Map<string, { x: number; y: number }>();
  const XS = 92;
  const YS = 96;
  let col = 0;
  const walk = (n: TNode | null, depth: number) => {
    if (!n) return;
    walk(n.left, depth + 1);
    pos.set(n.id, { x: 60 + col * XS, y: 40 + depth * YS });
    col++;
    walk(n.right, depth + 1);
  };
  for (const r of roots) walk(r, 0);
  return pos;
}

export function treeGraph(roots: TNode[], codeEdges = false): StepGraph {
  const pos = layoutTree(roots);
  const nodes: StepGraphNode[] = [];
  const edges: StepGraphEdge[] = [];
  const walk = (n: TNode | null) => {
    if (!n) return;
    const p = pos.get(n.id)!;
    nodes.push({ id: n.id, value: n.val, label: n.label, x: p.x, y: p.y });
    if (n.left) {
      edges.push({ id: `${n.id}-L`, source: n.id, target: n.left.id, sourceHandle: "left", label: codeEdges ? "0" : undefined });
      walk(n.left);
    }
    if (n.right) {
      edges.push({ id: `${n.id}-R`, source: n.id, target: n.right.id, sourceHandle: "right", label: codeEdges ? "1" : undefined });
      walk(n.right);
    }
  };
  for (const r of roots) walk(r);
  return { nodes, edges };
}
