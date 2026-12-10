import type { Edge } from "@xyflow/react";
import type { AlgoStep, NodeVizState, RFNode } from "./types";
import { childrenMap, labelOf, needInput, type Child } from "./helpers";

type TreeOrder = "pre" | "in" | "post";

export function treeTraversal(
  nodes: RFNode[],
  edges: Edge[],
  startId: string,
  order: TreeOrder,
): AlgoStep[] {
  const children = childrenMap(edges);
  const label = new Map(nodes.map((n) => [n.id, labelOf(n)]));
  const steps: AlgoStep[] = [];
  const output: string[] = [];
  const done = new Set<string>();
  const seen = new Set<string>();
  const orderName = order === "pre" ? "preorder" : order === "in" ? "inorder" : "postorder";

  const snap = (current: string | null, note: string, activeEdgeId: string | null = null): AlgoStep => {
    const states: Record<string, NodeVizState> = {};
    for (const n of nodes) states[n.id] = "unvisited";
    for (const id of done) states[id] = "visited";
    if (current) states[current] = "current";
    return { states, note, activeEdgeId, frontier: [...output], frontierLabel: "Output" };
  };

  const visit = (id: string, edgeId: string | null) => {
    done.add(id);
    output.push(label.get(id)!);
    steps.push(snap(id, `Visit ${label.get(id)}`, edgeId));
  };

  const recurse = (id: string, edgeId: string | null) => {
    if (seen.has(id)) return;
    seen.add(id);
    const kids = children.get(id) ?? [];
    if (order === "pre") {
      visit(id, edgeId);
      for (const k of kids) recurse(k.target, k.edgeId);
    } else if (order === "post") {
      for (const k of kids) recurse(k.target, k.edgeId);
      visit(id, edgeId);
    } else {
      if (kids[0]) recurse(kids[0].target, kids[0].edgeId);
      visit(id, edgeId);
      for (const k of kids.slice(1)) recurse(k.target, k.edgeId);
    }
  };

  steps.push(snap(null, `Start ${orderName} at ${label.get(startId)}`));
  recurse(startId, null);
  steps.push(snap(null, `${orderName}: ${output.join(" → ")}`));
  return steps;
}

/** Level-order (breadth-first) traversal on a tree, showing level badges and output. */
export function treeLevelOrder(nodes: RFNode[], edges: Edge[], startId: string): AlgoStep[] {
  const children = childrenMap(edges);
  const label = new Map(nodes.map((n) => [n.id, labelOf(n)]));
  const targets = new Set(edges.map((e) => e.target));
  const root = nodes.find((n) => n.id === startId) ?? nodes.find((n) => !targets.has(n.id)) ?? nodes[0];
  if (!root) return needInput("Load a tree first");

  const queue: { id: string; level: number; edgeId: string | null }[] = [{ id: root.id, level: 0, edgeId: null }];
  const seen = new Set<string>([root.id]);
  const visited = new Set<string>();
  const levelMap = new Map<string, number>([[root.id, 0]]);
  const output: string[] = [];
  const steps: AlgoStep[] = [];

  const snap = (current: string | null, note: string, activeEdgeId: string | null = null): AlgoStep => {
    const states: Record<string, NodeVizState> = {};
    const badges: Record<string, string> = {};
    for (const n of nodes) {
      if (visited.has(n.id)) states[n.id] = "visited";
      else if (queue.some((q) => q.id === n.id)) states[n.id] = "frontier";
      else states[n.id] = "unvisited";
      if (levelMap.has(n.id)) badges[n.id] = `L${levelMap.get(n.id)}`;
    }
    if (current) states[current] = "current";
    return {
      states,
      badges,
      note,
      activeEdgeId,
      frontier: queue.map((q) => label.get(q.id)!),
      frontierLabel: "Queue",
    };
  };

  steps.push(snap(null, `Start level-order traversal at ${label.get(root.id)} (L0)`));
  while (queue.length > 0) {
    const { id, level, edgeId } = queue.shift()!;
    visited.add(id);
    output.push(label.get(id)!);
    steps.push(snap(id, `Visit ${label.get(id)} at level ${level}`, edgeId));
    for (const k of children.get(id) ?? []) {
      if (!seen.has(k.target)) {
        seen.add(k.target);
        levelMap.set(k.target, level + 1);
        queue.push({ id: k.target, level: level + 1, edgeId: k.edgeId });
        steps.push(snap(id, `Enqueue ${label.get(k.target)} (L${level + 1})`, k.edgeId));
      }
    }
  }
  steps.push(snap(null, `Level-order: ${output.join(" → ")}`));
  return steps;
}

/** Binary-search-tree lookup (follows the ordering invariant). */
export function bstSearch(nodes: RFNode[], edges: Edge[], startId: string): AlgoStep[] {
  const label = new Map(nodes.map((n) => [n.id, labelOf(n)]));
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const children = childrenMap(edges);
  const numOf = (id: string): number => {
    const v = byId.get(id)!.data.values.value;
    return typeof v === "number" ? v : Number(v);
  };
  const targets = new Set(edges.map((e) => e.target));
  const root = nodes.find((n) => !targets.has(n.id));
  const visited = new Set<string>();
  const snap = (current: string | null, note: string, activeEdgeId: string | null = null): AlgoStep => {
    const states: Record<string, NodeVizState> = {};
    for (const n of nodes) states[n.id] = visited.has(n.id) ? "visited" : "unvisited";
    if (current) states[current] = "current";
    return { states, note, activeEdgeId, frontier: [], frontierLabel: "" };
  };
  if (!root) return needInput("No root found — every node has a parent (load a tree, e.g. the Binary Tree example)");
  const key = numOf(startId);
  const steps: AlgoStep[] = [
    snap(
      root.id,
      startId === root.id
        ? `Search for ${key} — the root's own value (select a different target node first for a longer search)`
        : `Search for ${key}, starting at the root ${label.get(root.id)}`,
    ),
  ];
  let cur: string | null = root.id;
  while (cur) {
    visited.add(cur);
    const cv = numOf(cur);
    if (cv === key) {
      steps.push(snap(cur, `${cv} = ${key} — found it!`));
      return steps;
    }
    const kids: Child[] = children.get(cur) ?? [];
    const goLeft = key < cv;
    const child = kids.find((k) => k.port === (goLeft ? "left" : "right"));
    steps.push(snap(cur, `${key} ${goLeft ? "<" : ">"} ${cv} → go ${goLeft ? "left" : "right"}`, child?.edgeId ?? null));
    if (!child) {
      steps.push(snap(cur, `No ${goLeft ? "left" : "right"} child — ${key} is not in the tree`));
      return steps;
    }
    cur = child.target;
  }
  return steps;
}
