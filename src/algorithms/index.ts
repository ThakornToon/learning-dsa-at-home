import type { Edge, Node } from "@xyflow/react";
import type { DsaNodeData } from "../model/types";

export type NodeVizState = "current" | "visited" | "frontier" | "unvisited";
export type EdgeVizState = "tree" | "candidate" | "rejected";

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
}

type RFNode = Node<DsaNodeData>;

function labelOf(n: RFNode): string {
  const v = n.data.values;
  if (typeof v.label === "string" && v.label.trim()) return v.label;
  if (v.value !== undefined && v.value !== null && v.value !== "") return String(v.value);
  return n.id;
}

/** Adjacency map following edge direction; undirected edges (no arrow) go both ways. */
function buildAdjacency(edges: Edge[]): Map<string, string[]> {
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

function edgeBetween(edges: Edge[], a: string, b: string): string | null {
  const e = edges.find(
    (x) =>
      (x.source === a && x.target === b) ||
      (!x.markerEnd && x.source === b && x.target === a),
  );
  return e ? e.id : null;
}

export function bfs(nodes: RFNode[], edges: Edge[], startId: string): AlgoStep[] {
  const adj = buildAdjacency(edges);
  const label = new Map(nodes.map((n) => [n.id, labelOf(n)]));
  const steps: AlgoStep[] = [];
  const visited = new Set<string>();
  const inQueue = new Set<string>();
  const queue: string[] = [];

  const snap = (current: string | null, note: string, activeEdgeId: string | null = null): AlgoStep => {
    const states: Record<string, NodeVizState> = {};
    for (const n of nodes) states[n.id] = "unvisited";
    for (const id of visited) states[id] = "visited";
    for (const id of queue) states[id] = "frontier";
    if (current) states[current] = "current";
    return { states, note, activeEdgeId, frontier: queue.map((id) => label.get(id)!), frontierLabel: "Queue" };
  };

  queue.push(startId);
  inQueue.add(startId);
  steps.push(snap(null, `Start BFS at ${label.get(startId)}`));

  while (queue.length) {
    const node = queue.shift()!;
    inQueue.delete(node);
    visited.add(node);
    steps.push(snap(node, `Visit ${label.get(node)}`));
    for (const nb of adj.get(node) ?? []) {
      if (!visited.has(nb) && !inQueue.has(nb)) {
        queue.push(nb);
        inQueue.add(nb);
        steps.push(snap(node, `Discover ${label.get(nb)} — enqueue`, edgeBetween(edges, node, nb)));
      }
    }
  }
  steps.push(snap(null, "BFS complete"));
  return steps;
}

export function dfs(nodes: RFNode[], edges: Edge[], startId: string): AlgoStep[] {
  const adj = buildAdjacency(edges);
  const label = new Map(nodes.map((n) => [n.id, labelOf(n)]));
  const steps: AlgoStep[] = [];
  const visited = new Set<string>();
  const stack: string[] = [];

  const snap = (current: string | null, note: string, activeEdgeId: string | null = null): AlgoStep => {
    const states: Record<string, NodeVizState> = {};
    for (const n of nodes) states[n.id] = "unvisited";
    for (const id of stack) if (!visited.has(id)) states[id] = "frontier";
    for (const id of visited) states[id] = "visited";
    if (current) states[current] = "current";
    return { states, note, activeEdgeId, frontier: stack.map((id) => label.get(id)!), frontierLabel: "Stack" };
  };

  stack.push(startId);
  steps.push(snap(null, `Start DFS at ${label.get(startId)}`));

  while (stack.length) {
    const node = stack.pop()!;
    if (visited.has(node)) continue;
    visited.add(node);
    steps.push(snap(node, `Visit ${label.get(node)}`));
    // Reverse so the first listed neighbour is explored first.
    for (const nb of (adj.get(node) ?? []).slice().reverse()) {
      if (!visited.has(nb)) {
        stack.push(nb);
        steps.push(snap(node, `Push ${label.get(nb)}`, edgeBetween(edges, node, nb)));
      }
    }
  }
  steps.push(snap(null, "DFS complete"));
  return steps;
}

interface Child {
  target: string;
  port: string;
  edgeId: string;
}

/** Ordered children per node (sorted by source-port name, so `left` before `right`). */
function childrenMap(edges: Edge[]): Map<string, Child[]> {
  const m = new Map<string, Child[]>();
  for (const e of edges) {
    if (!m.has(e.source)) m.set(e.source, []);
    m.get(e.source)!.push({ target: e.target, port: e.sourceHandle ?? "", edgeId: e.id });
  }
  for (const list of m.values()) list.sort((a, b) => a.port.localeCompare(b.port));
  return m;
}

type TreeOrder = "pre" | "in" | "post";

function treeTraversal(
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

// ---------- Sorting animations (operate on a left-to-right row of numeric nodes) ----------

function arrayFrom(nodes: RFNode[]): { ids: string[]; vals: number[] } {
  const arr = nodes
    .filter((n) => typeof n.data.values.value === "number")
    .sort((a, b) => a.position.x - b.position.x);
  return { ids: arr.map((n) => n.id), vals: arr.map((n) => n.data.values.value as number) };
}

function sortSnapper(ids: string[]) {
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

const rangeSet = (from: number, to: number) => {
  const s = new Set<number>();
  for (let i = from; i < to; i++) s.add(i);
  return s;
};

export function bubbleSort(nodes: RFNode[]): AlgoStep[] {
  const { ids, vals } = arrayFrom(nodes);
  const snap = sortSnapper(ids);
  const a = vals.slice();
  const n = a.length;
  if (n < 2) return [snap(a, "Need at least two numeric nodes", [], new Set())];
  const steps = [snap(a, "Start bubble sort", [], new Set())];
  for (let i = 0; i < n - 1; i++) {
    const sorted = rangeSet(n - i, n);
    for (let j = 0; j < n - 1 - i; j++) {
      steps.push(snap(a, `Compare ${a[j]} and ${a[j + 1]}`, [j, j + 1], sorted));
      if (a[j] > a[j + 1]) {
        [a[j], a[j + 1]] = [a[j + 1], a[j]];
        steps.push(snap(a, `${a[j + 1]} > ${a[j]} — swap`, [j, j + 1], sorted));
      }
    }
  }
  steps.push(snap(a, "Sorted", [], rangeSet(0, n)));
  return steps;
}

export function selectionSort(nodes: RFNode[]): AlgoStep[] {
  const { ids, vals } = arrayFrom(nodes);
  const snap = sortSnapper(ids);
  const a = vals.slice();
  const n = a.length;
  if (n < 2) return [snap(a, "Need at least two numeric nodes", [], new Set())];
  const steps = [snap(a, "Start selection sort", [], new Set())];
  for (let i = 0; i < n - 1; i++) {
    const sorted = rangeSet(0, i);
    let min = i;
    for (let j = i + 1; j < n; j++) {
      steps.push(snap(a, `Find min: compare ${a[j]} with ${a[min]}`, [min, j], sorted));
      if (a[j] < a[min]) min = j;
    }
    if (min !== i) {
      [a[i], a[min]] = [a[min], a[i]];
      steps.push(snap(a, `Place ${a[i]} at position ${i}`, [i, min], sorted));
    }
  }
  steps.push(snap(a, "Sorted", [], rangeSet(0, n)));
  return steps;
}

export function insertionSort(nodes: RFNode[]): AlgoStep[] {
  const { ids, vals } = arrayFrom(nodes);
  const snap = sortSnapper(ids);
  const a = vals.slice();
  const n = a.length;
  if (n < 2) return [snap(a, "Need at least two numeric nodes", [], new Set())];
  const steps = [snap(a, "Start insertion sort", [], new Set([0]))];
  for (let i = 1; i < n; i++) {
    const key = a[i];
    let j = i - 1;
    steps.push(snap(a, `Insert ${key} into the sorted prefix`, [i], rangeSet(0, i)));
    while (j >= 0 && a[j] > key) {
      a[j + 1] = a[j];
      steps.push(snap(a, `${a[j + 1]} > ${key} — shift right`, [j, j + 1], rangeSet(0, i + 1)));
      j--;
    }
    a[j + 1] = key;
    steps.push(snap(a, `Place ${key}`, [j + 1], rangeSet(0, i + 1)));
  }
  steps.push(snap(a, "Sorted", [], rangeSet(0, n)));
  return steps;
}

// ---------- Dijkstra (edge labels are read as weights; non-numeric = 1) ----------

function weightOf(edge: Edge): number {
  const w = Number(typeof edge.label === "string" ? edge.label : NaN);
  return Number.isFinite(w) ? w : 1;
}

export function dijkstra(nodes: RFNode[], edges: Edge[], startId: string): AlgoStep[] {
  const adj = new Map<string, { to: string; w: number; edgeId: string }[]>();
  const add = (a: string, b: string, w: number, edgeId: string) => {
    if (!adj.has(a)) adj.set(a, []);
    adj.get(a)!.push({ to: b, w, edgeId });
  };
  for (const e of edges) {
    const w = weightOf(e);
    add(e.source, e.target, w, e.id);
    if (!e.markerEnd) add(e.target, e.source, w, e.id);
  }

  const label = new Map(nodes.map((n) => [n.id, labelOf(n)]));
  const dist = new Map<string, number>(nodes.map((n) => [n.id, Infinity]));
  dist.set(startId, 0);
  const visited = new Set<string>();
  const steps: AlgoStep[] = [];
  const fmt = (d: number) => (d === Infinity ? "∞" : String(d));

  const snap = (current: string | null, note: string, activeEdgeId: string | null = null): AlgoStep => {
    const states: Record<string, NodeVizState> = {};
    const badges: Record<string, string> = {};
    for (const n of nodes) {
      const d = dist.get(n.id)!;
      badges[n.id] = fmt(d);
      if (visited.has(n.id)) states[n.id] = "visited";
      else if (d < Infinity) states[n.id] = "frontier";
      else states[n.id] = "unvisited";
    }
    if (current) states[current] = "current";
    const pq = nodes
      .filter((n) => !visited.has(n.id) && dist.get(n.id)! < Infinity)
      .sort((a, b) => dist.get(a.id)! - dist.get(b.id)!)
      .map((n) => `${label.get(n.id)}(${fmt(dist.get(n.id)!)})`);
    return { states, badges, note, activeEdgeId, frontier: pq, frontierLabel: "PQ" };
  };

  steps.push(snap(null, `Start Dijkstra at ${label.get(startId)} — dist 0, others ∞`));

  for (;;) {
    let u: string | null = null;
    let best = Infinity;
    for (const n of nodes) {
      const d = dist.get(n.id)!;
      if (!visited.has(n.id) && d < best) {
        best = d;
        u = n.id;
      }
    }
    if (u === null) break; // remaining nodes are unreachable
    visited.add(u);
    steps.push(snap(u, `Finalize ${label.get(u)} (dist ${fmt(dist.get(u)!)})`));
    for (const { to, w, edgeId } of adj.get(u) ?? []) {
      if (visited.has(to)) continue;
      const nd = dist.get(u)! + w;
      if (nd < dist.get(to)!) {
        dist.set(to, nd);
        steps.push(snap(u, `Relax ${label.get(u)}→${label.get(to)}: dist ${nd}`, edgeId));
      } else {
        steps.push(snap(u, `${label.get(u)}→${label.get(to)}: ${nd} ≥ ${fmt(dist.get(to)!)}, keep`, edgeId));
      }
    }
  }

  steps.push(snap(null, "Dijkstra complete — badges show shortest distances"));
  return steps;
}

// ---------- Minimum spanning tree (undirected; edge labels are weights) ----------

function weightedAdjacency(edges: Edge[]): Map<string, { to: string; w: number; edgeId: string }[]> {
  const adj = new Map<string, { to: string; w: number; edgeId: string }[]>();
  const add = (a: string, b: string, w: number, edgeId: string) => {
    if (!adj.has(a)) adj.set(a, []);
    adj.get(a)!.push({ to: b, w, edgeId });
  };
  for (const e of edges) {
    const w = weightOf(e);
    add(e.source, e.target, w, e.id);
    add(e.target, e.source, w, e.id); // MST treats edges as undirected
  }
  return adj;
}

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
    if (bestEdge === null || bestTo === null) break; // no more reachable nodes
    steps.push(snap(`Cheapest edge leaving the tree: ${label.get(edgeById.get(bestEdge)!.source)}–${label.get(edgeById.get(bestEdge)!.target)} (w=${bestW})`, bestEdge));
    inTree.add(bestTo);
    tree.add(bestEdge);
    total += bestW;
    steps.push(snap(`Add ${label.get(bestTo)} (total ${total})`, bestEdge, bestTo));
  }
  steps.push(snap(`MST complete — total weight ${total}`));
  return steps;
}

// ---------- A* (geometric: edge cost & heuristic are straight-line distance) ----------

export function aStar(nodes: RFNode[], edges: Edge[], startId: string, goalId: string): AlgoStep[] {
  const label = new Map(nodes.map((n) => [n.id, labelOf(n)]));
  const pos = new Map(nodes.map((n) => [n.id, n.position]));
  const d2 = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);

  const adj = new Map<string, { to: string; w: number; edgeId: string }[]>();
  const add = (a: string, b: string, edgeId: string) => {
    if (!adj.has(a)) adj.set(a, []);
    adj.get(a)!.push({ to: b, w: d2(pos.get(a)!, pos.get(b)!), edgeId });
  };
  for (const e of edges) {
    add(e.source, e.target, e.id);
    add(e.target, e.source, e.id);
  }

  const goalPos = pos.get(goalId)!;
  const h = (id: string) => d2(pos.get(id)!, goalPos);
  const g = new Map<string, number>(nodes.map((n) => [n.id, Infinity]));
  g.set(startId, 0);
  const cameEdge = new Map<string, string>();
  const cameFrom = new Map<string, string>();
  const open = new Set<string>([startId]);
  const closed = new Set<string>();
  const steps: AlgoStep[] = [];
  const fmt = (d: number) => (d === Infinity ? "∞" : String(Math.round(d)));

  const snap = (
    current: string | null,
    note: string,
    activeEdgeId: string | null = null,
    pathEdges?: Set<string>,
  ): AlgoStep => {
    const states: Record<string, NodeVizState> = {};
    const badges: Record<string, string> = {};
    for (const n of nodes) {
      badges[n.id] = fmt(g.get(n.id)!);
      if (closed.has(n.id)) states[n.id] = "visited";
      else if (open.has(n.id)) states[n.id] = "frontier";
      else states[n.id] = "unvisited";
    }
    if (current) states[current] = "current";
    const edgeStates: Record<string, EdgeVizState> = {};
    if (pathEdges) for (const id of pathEdges) edgeStates[id] = "tree";
    const openList = [...open]
      .sort((a, b) => g.get(a)! + h(a) - (g.get(b)! + h(b)))
      .map((id) => `${label.get(id)}(${fmt(g.get(id)! + h(id))})`);
    return { states, badges, edgeStates, note, activeEdgeId, frontier: openList, frontierLabel: "Open (by f)" };
  };

  steps.push(snap(startId, `A* from ${label.get(startId)} to ${label.get(goalId)} — badge shows g`));

  while (open.size > 0) {
    let u: string | null = null;
    let bestF = Infinity;
    for (const id of open) {
      const f = g.get(id)! + h(id);
      if (f < bestF) {
        bestF = f;
        u = id;
      }
    }
    if (u === null) break;

    if (u === goalId) {
      const pathEdges = new Set<string>();
      let cur = goalId;
      while (cameEdge.has(cur)) {
        pathEdges.add(cameEdge.get(cur)!);
        cur = cameFrom.get(cur)!;
      }
      steps.push(snap(goalId, `Reached ${label.get(goalId)} — path cost ${fmt(g.get(goalId)!)}`, null, pathEdges));
      return steps;
    }

    open.delete(u);
    closed.add(u);
    steps.push(snap(u, `Expand ${label.get(u)} (g=${fmt(g.get(u)!)}, f=${fmt(g.get(u)! + h(u))})`));
    for (const { to, w, edgeId } of adj.get(u) ?? []) {
      if (closed.has(to)) continue;
      const tentative = g.get(u)! + w;
      if (tentative < g.get(to)!) {
        g.set(to, tentative);
        cameFrom.set(to, u);
        cameEdge.set(to, edgeId);
        open.add(to);
        steps.push(snap(u, `${label.get(to)}: better path, g=${fmt(tentative)}`, edgeId));
      }
    }
  }

  steps.push(snap(null, `No path to ${label.get(goalId)}`));
  return steps;
}

export interface AlgoDef {
  id: string;
  label: string;
  /** When true, the algorithm needs a second node: the user picks it by clicking. */
  needsGoal?: boolean;
  run: (nodes: RFNode[], edges: Edge[], startId: string, goalId?: string) => AlgoStep[];
}

export const ALGORITHMS: AlgoDef[] = [
  { id: "bfs", label: "BFS (breadth-first)", run: bfs },
  { id: "dfs", label: "DFS (depth-first)", run: dfs },
  { id: "preorder", label: "Tree preorder", run: (n, e, s) => treeTraversal(n, e, s, "pre") },
  { id: "inorder", label: "Tree inorder", run: (n, e, s) => treeTraversal(n, e, s, "in") },
  { id: "postorder", label: "Tree postorder", run: (n, e, s) => treeTraversal(n, e, s, "post") },
  { id: "bubble", label: "Bubble sort", run: (n) => bubbleSort(n) },
  { id: "selection", label: "Selection sort", run: (n) => selectionSort(n) },
  { id: "insertion", label: "Insertion sort", run: (n) => insertionSort(n) },
  { id: "dijkstra", label: "Dijkstra (edge labels = weights)", run: dijkstra },
  { id: "kruskal", label: "MST — Kruskal", run: (n, e) => kruskal(n, e) },
  { id: "prim", label: "MST — Prim", run: prim },
  {
    id: "astar",
    label: "A* — pick a goal node",
    needsGoal: true,
    run: (n, e, s, goalId) => (goalId ? aStar(n, e, s, goalId) : []),
  },
];
