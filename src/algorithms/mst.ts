import type { Edge } from "@xyflow/react";
import type { AlgoStep, EdgeVizState, NodeVizState, RFNode } from "./types";
import { labelOf, weightOf, weightedAdjacency } from "./helpers";

export function kruskal(nodes: RFNode[], edges: Edge[]): AlgoStep[] {
  const label = new Map(nodes.map((n) => [n.id, labelOf(n)]));
  const edgeById = new Map(edges.map((e) => [e.id, e]));
  const parent = new Map(nodes.map((n) => [n.id, n.id]));
  const find = (x: string): string => {
    while (parent.get(x) !== x) {
      parent.set(x, parent.get(parent.get(x)!)!);
      x = parent.get(x)!;
    }
    return x;
  };

  const tree = new Set<string>();
  const rejected = new Set<string>();
  let total = 0;

  const snap = (note: string, candidate: string | null = null): AlgoStep => {
    const states: Record<string, NodeVizState> = {};
    const inTree = new Set<string>();
    for (const id of tree) {
      const e = edgeById.get(id)!;
      inTree.add(e.source);
      inTree.add(e.target);
    }
    for (const n of nodes) if (inTree.has(n.id)) states[n.id] = "visited";
    const edgeStates: Record<string, EdgeVizState> = {};
    for (const id of tree) edgeStates[id] = "tree";
    for (const id of rejected) edgeStates[id] = "rejected";
    if (candidate && !tree.has(candidate) && !rejected.has(candidate)) edgeStates[candidate] = "candidate";
    return {
      states,
      edgeStates,
      note,
      activeEdgeId: null,
      frontier: [...tree].map((id) => `${label.get(edgeById.get(id)!.source)}–${label.get(edgeById.get(id)!.target)}`),
      frontierLabel: "MST",
    };
  };

  const sorted = edges.slice().sort((a, b) => weightOf(a) - weightOf(b));
  const steps: AlgoStep[] = [snap("Sort edges by weight, then add the smallest that joins two trees")];
  for (const e of sorted) {
    const w = weightOf(e);
    steps.push(snap(`Consider ${label.get(e.source)}–${label.get(e.target)} (w=${w})`, e.id));
    if (find(e.source) !== find(e.target)) {
      parent.set(find(e.source), find(e.target));
      tree.add(e.id);
      total += w;
      steps.push(snap(`Add it — joins two trees (total ${total})`, e.id));
    } else {
      rejected.add(e.id);
      steps.push(snap(`Skip it — both ends already connected (would make a cycle)`, e.id));
    }
  }
  steps.push(snap(`MST complete — total weight ${total}`));
  return steps;
}

export function prim(nodes: RFNode[], edges: Edge[], startId: string): AlgoStep[] {
  const label = new Map(nodes.map((n) => [n.id, labelOf(n)]));
  const edgeById = new Map(edges.map((e) => [e.id, e]));
  const adj = weightedAdjacency(edges);
  const inTree = new Set<string>([startId]);
  const tree = new Set<string>();
  let total = 0;

  const snap = (note: string, candidate: string | null = null, current: string | null = null): AlgoStep => {
    const states: Record<string, NodeVizState> = {};
    for (const n of nodes) if (inTree.has(n.id)) states[n.id] = "visited";
    if (current) states[current] = "current";
    const edgeStates: Record<string, EdgeVizState> = {};
    for (const id of tree) edgeStates[id] = "tree";
    if (candidate && !tree.has(candidate)) edgeStates[candidate] = "candidate";
    return {
      states,
      edgeStates,
      note,
      activeEdgeId: null,
      frontier: [...inTree].map((id) => label.get(id)!),
      frontierLabel: "In tree",
    };
  };

  const steps: AlgoStep[] = [snap(`Start Prim at ${label.get(startId)}`)];
  for (;;) {
    let bestEdge: string | null = null;
    let bestTo: string | null = null;
    let bestW = Infinity;
    for (const u of inTree) {
      for (const { to, w, edgeId } of adj.get(u) ?? []) {
        if (!inTree.has(to) && w < bestW) {
          bestW = w;
          bestEdge = edgeId;
          bestTo = to;
        }
      }
    }
    if (bestEdge === null || bestTo === null) break;
    steps.push(snap(`Cheapest edge leaving the tree: ${label.get(edgeById.get(bestEdge)!.source)}–${label.get(edgeById.get(bestEdge)!.target)} (w=${bestW})`, bestEdge));
    inTree.add(bestTo);
    tree.add(bestEdge);
    total += bestW;
    steps.push(snap(`Add ${label.get(bestTo)} (total ${total})`, bestEdge, bestTo));
  }
  steps.push(snap(`MST complete — total weight ${total}`));
  return steps;
}
