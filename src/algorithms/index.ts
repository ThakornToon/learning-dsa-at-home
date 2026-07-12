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
}
export interface StepGraphEdge {
  id: string;
  source: string;
  target: string;
  sourceHandle?: string; // "left" | "right"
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

type RFNode = Node<DsaNodeData>;

/** A blank animation step to spread over: `{ ...emptyStep(), states, note }`. */
function emptyStep(): AlgoStep {
  return { states: {}, note: "", activeEdgeId: null, frontier: [], frontierLabel: "" };
}

/** Single-step "wrong input" result; the playback bar offers to load the matching example. */
function needInput(note: string): AlgoStep[] {
  return [{ ...emptyStep(), note, inputNeeded: true }];
}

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

/**
 * Lomuto partition of a[lo..hi] around a[hi], narrating every compare/move into
 * `steps` (positions in `marked` render as settled). Returns the pivot's final
 * index. Shared by quicksort and quickselect.
 */
function lomutoPartition(
  a: number[],
  lo: number,
  hi: number,
  snap: ReturnType<typeof sortSnapper>,
  steps: AlgoStep[],
  marked: Set<number>,
): number {
  const pivot = a[hi];
  steps.push(snap(a, `Partition positions ${lo}..${hi} around pivot ${pivot}`, [hi], marked));
  let i = lo;
  for (let j = lo; j < hi; j++) {
    steps.push(snap(a, `Compare ${a[j]} with pivot ${pivot}`, [j, hi], marked));
    if (a[j] < pivot) {
      if (i !== j) {
        [a[i], a[j]] = [a[j], a[i]];
        steps.push(snap(a, `${a[i]} < ${pivot} — move into the left part`, [i, j], marked));
      }
      i++;
    }
  }
  [a[i], a[hi]] = [a[hi], a[i]];
  return i;
}

export function bubbleSort(nodes: RFNode[]): AlgoStep[] {
  const { ids, vals } = arrayFrom(nodes);
  const snap = sortSnapper(ids);
  const a = vals.slice();
  const n = a.length;
  if (n < 2) return needInput("Need at least two numeric nodes");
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

export function mergeSort(nodes: RFNode[]): AlgoStep[] {
  const { ids, vals } = arrayFrom(nodes);
  const snap = sortSnapper(ids);
  const a = vals.slice();
  const n = a.length;
  if (n < 2) return needInput("Need at least two numeric nodes");
  const steps = [snap(a, "Start merge sort (divide, then merge sorted halves)", [], new Set())];
  const sortRange = (lo: number, hi: number) => {
    if (hi - lo < 2) return;
    const mid = (lo + hi) >> 1;
    sortRange(lo, mid);
    sortRange(mid, hi);
    steps.push(
      snap(a, `Merge [${a.slice(lo, mid).join(", ")}] and [${a.slice(mid, hi).join(", ")}]`, [], new Set()),
    );
    const merged: number[] = [];
    let i = lo;
    let j = mid;
    while (i < mid && j < hi) {
      steps.push(snap(a, `Compare ${a[i]} and ${a[j]}`, [i, j], new Set()));
      if (a[i] <= a[j]) merged.push(a[i++]);
      else merged.push(a[j++]);
    }
    while (i < mid) merged.push(a[i++]);
    while (j < hi) merged.push(a[j++]);
    for (let k = 0; k < merged.length; k++) a[lo + k] = merged[k];
    steps.push(snap(a, `Merged → [${merged.join(", ")}]`, [], rangeSet(lo, hi)));
  };
  sortRange(0, n);
  steps.push(snap(a, "Sorted", [], rangeSet(0, n)));
  return steps;
}

export function quickSort(nodes: RFNode[]): AlgoStep[] {
  const { ids, vals } = arrayFrom(nodes);
  const snap = sortSnapper(ids);
  const a = vals.slice();
  const n = a.length;
  if (n < 2) return needInput("Need at least two numeric nodes");
  const done = new Set<number>();
  const steps = [snap(a, "Start quicksort (Lomuto partition, last element as pivot)", [], done)];
  const qsort = (lo: number, hi: number) => {
    if (lo > hi) return;
    if (lo === hi) {
      done.add(lo);
      return;
    }
    const i = lomutoPartition(a, lo, hi, snap, steps, done);
    done.add(i);
    steps.push(snap(a, `Place pivot ${a[i]} at its final position ${i}`, [i], done));
    qsort(lo, i - 1);
    qsort(i + 1, hi);
  };
  qsort(0, n - 1);
  steps.push(snap(a, "Sorted", [], rangeSet(0, n)));
  return steps;
}

export function heapSort(nodes: RFNode[]): AlgoStep[] {
  const { ids, vals } = arrayFrom(nodes);
  const snap = sortSnapper(ids);
  const a = vals.slice();
  const n = a.length;
  if (n < 2) return needInput("Need at least two numeric nodes");
  const steps = [snap(a, "Start heapsort — build a max-heap over the array", [], new Set())];
  const siftDown = (start: number, end: number, sorted: Set<number>) => {
    let root = start;
    for (;;) {
      let child = 2 * root + 1;
      if (child >= end) break;
      if (child + 1 < end && a[child + 1] > a[child]) child++;
      steps.push(snap(a, `Sift down: compare ${a[root]} with larger child ${a[child]}`, [root, child], sorted));
      if (a[root] < a[child]) {
        [a[root], a[child]] = [a[child], a[root]];
        steps.push(snap(a, `Swap ${a[child]} up`, [root, child], sorted));
        root = child;
      } else break;
    }
  };
  for (let i = (n >> 1) - 1; i >= 0; i--) siftDown(i, n, new Set());
  steps.push(snap(a, "Max-heap built — the maximum is now at the front", [], new Set()));
  const sorted = new Set<number>();
  for (let end = n - 1; end > 0; end--) {
    [a[0], a[end]] = [a[end], a[0]];
    sorted.add(end);
    steps.push(snap(a, `Move max ${a[end]} to the sorted tail, then re-heapify`, [0, end], sorted));
    siftDown(0, end, sorted);
  }
  sorted.add(0);
  steps.push(snap(a, "Sorted", [], rangeSet(0, n)));
  return steps;
}

export function selectionSort(nodes: RFNode[]): AlgoStep[] {
  const { ids, vals } = arrayFrom(nodes);
  const snap = sortSnapper(ids);
  const a = vals.slice();
  const n = a.length;
  if (n < 2) return needInput("Need at least two numeric nodes");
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
  if (n < 2) return needInput("Need at least two numeric nodes");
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

// ---------- Bellman-Ford (edge labels = weights; handles negative weights) ----------

export function bellmanFord(nodes: RFNode[], edges: Edge[], startId: string): AlgoStep[] {
  // Directed edges are honoured; undirected edges (no arrow) relax both ways.
  const dir: { from: string; to: string; w: number; edgeId: string }[] = [];
  for (const e of edges) {
    const w = weightOf(e);
    dir.push({ from: e.source, to: e.target, w, edgeId: e.id });
    if (!e.markerEnd) dir.push({ from: e.target, to: e.source, w, edgeId: e.id });
  }

  const label = new Map(nodes.map((n) => [n.id, labelOf(n)]));
  const dist = new Map<string, number>(nodes.map((n) => [n.id, Infinity]));
  dist.set(startId, 0);
  const steps: AlgoStep[] = [];
  const fmt = (d: number) => (d === Infinity ? "∞" : String(d));

  const snap = (current: string | null, note: string, activeEdgeId: string | null = null): AlgoStep => {
    const states: Record<string, NodeVizState> = {};
    const badges: Record<string, string> = {};
    for (const n of nodes) {
      const d = dist.get(n.id)!;
      badges[n.id] = fmt(d);
      states[n.id] = d < Infinity ? "visited" : "unvisited";
    }
    if (current) states[current] = "current";
    const reached = nodes
      .filter((n) => dist.get(n.id)! < Infinity)
      .sort((a, b) => dist.get(a.id)! - dist.get(b.id)!)
      .map((n) => `${label.get(n.id)}(${fmt(dist.get(n.id)!)})`);
    return { states, badges, note, activeEdgeId, frontier: reached, frontierLabel: "dist" };
  };

  steps.push(snap(startId, `Start Bellman-Ford at ${label.get(startId)} — dist 0, others ∞`));

  const rounds = Math.max(1, nodes.length - 1);
  for (let round = 1; round <= rounds; round++) {
    let changed = false;
    for (const { from, to, w, edgeId } of dir) {
      if (dist.get(from)! === Infinity) continue;
      const nd = dist.get(from)! + w;
      if (nd < dist.get(to)!) {
        dist.set(to, nd);
        changed = true;
        steps.push(snap(to, `Round ${round}: relax ${label.get(from)}→${label.get(to)} = ${nd}`, edgeId));
      }
    }
    if (!changed) {
      steps.push(snap(null, `Round ${round}: no distance improved — stop early`));
      break;
    }
  }

  // One extra pass: any further improvement means a reachable negative cycle.
  for (const { from, to, w, edgeId } of dir) {
    if (dist.get(from)! !== Infinity && dist.get(from)! + w < dist.get(to)!) {
      steps.push(snap(to, `Negative cycle detected on ${label.get(from)}→${label.get(to)} — no shortest paths`, edgeId));
      return steps;
    }
  }

  steps.push(snap(null, "Bellman-Ford complete — badges show shortest distances"));
  return steps;
}

// ---------- Strongly connected components (Kosaraju, two DFS passes) ----------

export function scc(nodes: RFNode[], edges: Edge[]): AlgoStep[] {
  const label = new Map(nodes.map((n) => [n.id, labelOf(n)]));
  const adj = new Map<string, string[]>();
  const radj = new Map<string, string[]>();
  const push = (m: Map<string, string[]>, a: string, b: string) => {
    if (!m.has(a)) m.set(a, []);
    m.get(a)!.push(b);
  };
  for (const e of edges) {
    push(adj, e.source, e.target);
    push(radj, e.target, e.source);
    if (!e.markerEnd) {
      push(adj, e.target, e.source);
      push(radj, e.source, e.target);
    }
  }

  const comp = new Map<string, number>();
  const steps: AlgoStep[] = [];
  const badges = () => {
    const b: Record<string, string> = {};
    for (const [id, c] of comp) b[id] = `#${c + 1}`;
    return b;
  };
  const snap = (current: string | null, note: string): AlgoStep => {
    const states: Record<string, NodeVizState> = {};
    for (const n of nodes) states[n.id] = comp.has(n.id) ? "visited" : "unvisited";
    if (current) states[current] = "current";
    return { states, badges: badges(), note, activeEdgeId: null, frontier: [], frontierLabel: "" };
  };

  // Pass 1: DFS on G, record vertices by finish time.
  const order: string[] = [];
  const seen = new Set<string>();
  const dfs1 = (u: string) => {
    seen.add(u);
    for (const v of adj.get(u) ?? []) if (!seen.has(v)) dfs1(v);
    order.push(u);
  };
  steps.push(snap(null, "Pass 1: DFS on the graph, recording finish order"));
  for (const n of nodes) if (!seen.has(n.id)) dfs1(n.id);

  // Pass 2: DFS on the reversed graph in reverse finish order → each tree is one SCC.
  const assigned = new Set<string>();
  let c = 0;
  const dfs2 = (u: string, id: number) => {
    assigned.add(u);
    comp.set(u, id);
    steps.push(snap(u, `Assign ${label.get(u)} to component #${id + 1}`));
    for (const v of radj.get(u) ?? []) if (!assigned.has(v)) dfs2(v, id);
  };
  steps.push(snap(null, "Pass 2: DFS on the reversed graph in reverse finish order"));
  for (let i = order.length - 1; i >= 0; i--) {
    const u = order[i];
    if (!assigned.has(u)) {
      steps.push(snap(u, `New component #${c + 1} rooted at ${label.get(u)}`));
      dfs2(u, c);
      c++;
    }
  }

  steps.push(snap(null, `Done — found ${c} strongly connected component${c === 1 ? "" : "s"} (badges = component #)`));
  return steps;
}

// ---------- Quickselect: randomized selection, i-th order statistic (row) ----------

function ordinal(k: number): string {
  const s = ["th", "st", "nd", "rd"];
  const v = k % 100;
  return k + (s[(v - 20) % 10] ?? s[v] ?? s[0]);
}

export function quickSelect(nodes: RFNode[], startId?: string): AlgoStep[] {
  const { ids, vals } = arrayFrom(nodes);
  const snap = sortSnapper(ids);
  const a = vals.slice();
  const n = a.length;
  if (n < 1) return needInput("Need at least one numeric node");
  // Rank to find: the selected node's position in the row, else the median.
  let k = startId ? ids.indexOf(startId) + 1 : 0;
  if (k < 1) k = Math.ceil(n / 2);
  const decided = new Set<number>(); // positions no longer in the search window
  const steps = [snap(a, `Quickselect — find the ${ordinal(k)} smallest (rank ${k})`, [], decided)];
  let lo = 0;
  let hi = n - 1;
  const target = k - 1;
  while (lo <= hi) {
    if (lo === hi) {
      steps.push(snap(a, `Window has one element: ${a[lo]} is the ${ordinal(k)} smallest`, [lo], decided));
      break;
    }
    const i = lomutoPartition(a, lo, hi, snap, steps, decided);
    steps.push(snap(a, `Pivot ${a[i]} lands at position ${i}`, [i], decided));
    if (i === target) {
      steps.push(snap(a, `Position ${i} = rank ${k} — answer is ${a[i]}`, [i], decided));
      break;
    } else if (target < i) {
      for (let e = i; e <= hi; e++) decided.add(e);
      hi = i - 1;
      steps.push(snap(a, `Rank ${k} is to the left — discard the right part`, [], decided));
    } else {
      for (let e = lo; e <= i; e++) decided.add(e);
      lo = i + 1;
      steps.push(snap(a, `Rank ${k} is to the right — discard the left part`, [], decided));
    }
  }
  return steps;
}

// ---------- Counting inversions (divide & conquer, merge-sort based) ----------

export function countingInversions(nodes: RFNode[]): AlgoStep[] {
  const { ids, vals } = arrayFrom(nodes);
  const snap = sortSnapper(ids);
  const a = vals.slice();
  const n = a.length;
  if (n < 2) return needInput("Need at least two numeric nodes");
  let count = 0;
  const steps = [snap(a, "Count inversions (pairs out of order) while merge-sorting", [], new Set())];
  const rec = (lo: number, hi: number) => {
    if (hi - lo < 2) return;
    const mid = (lo + hi) >> 1;
    rec(lo, mid);
    rec(mid, hi);
    const merged: number[] = [];
    let i = lo;
    let j = mid;
    while (i < mid && j < hi) {
      steps.push(snap(a, `Compare left ${a[i]} and right ${a[j]}`, [i, j], new Set()));
      if (a[i] <= a[j]) {
        merged.push(a[i++]);
      } else {
        const inv = mid - i; // every remaining left element is > a[j]
        count += inv;
        steps.push(snap(a, `${a[j]} < ${a[i]} → +${inv} split inversion${inv === 1 ? "" : "s"} (total ${count})`, [i, j], new Set()));
        merged.push(a[j++]);
      }
    }
    while (i < mid) merged.push(a[i++]);
    while (j < hi) merged.push(a[j++]);
    for (let k = 0; k < merged.length; k++) a[lo + k] = merged[k];
    steps.push(snap(a, `Merged → [${a.slice(lo, hi).join(", ")}]`, [], rangeSet(lo, hi)));
  };
  rec(0, n);
  steps.push(snap(a, `Done — ${count} inversion${count === 1 ? "" : "s"} in total`, [], rangeSet(0, n)));
  return steps;
}

// ---------- Topological sort (DFS finish order on a directed graph) ----------

export function topoSort(nodes: RFNode[], edges: Edge[]): AlgoStep[] {
  const label = new Map(nodes.map((n) => [n.id, labelOf(n)]));
  const adj = new Map<string, { to: string; edgeId: string }[]>();
  for (const e of edges) {
    if (!adj.has(e.source)) adj.set(e.source, []);
    adj.get(e.source)!.push({ to: e.target, edgeId: e.id });
  }
  const state = new Map<string, "unvisited" | "active" | "done">(nodes.map((n) => [n.id, "unvisited"]));
  const order: string[] = []; // reverse finish order = topological order
  const steps: AlgoStep[] = [];
  const snap = (current: string | null, note: string, activeEdgeId: string | null = null): AlgoStep => {
    const states: Record<string, NodeVizState> = {};
    for (const n of nodes) {
      const s = state.get(n.id)!;
      states[n.id] = s === "done" ? "visited" : s === "active" ? "frontier" : "unvisited";
    }
    if (current) states[current] = "current";
    return { states, note, activeEdgeId, frontier: order.map((id) => label.get(id)!), frontierLabel: "Order" };
  };

  let cyclic = false;
  const visit = (u: string) => {
    state.set(u, "active");
    steps.push(snap(u, `Enter ${label.get(u)}`));
    for (const { to, edgeId } of adj.get(u) ?? []) {
      if (state.get(to) === "active") {
        cyclic = true;
        steps.push(snap(to, `Back edge ${label.get(u)}→${label.get(to)} — a cycle, so no topological order`, edgeId));
      } else if (state.get(to) === "unvisited") {
        visit(to);
      }
    }
    state.set(u, "done");
    order.unshift(u);
    steps.push(snap(u, `Finish ${label.get(u)} — prepend to the order`));
  };

  steps.push(snap(null, "Topological sort — each node is placed before everything it points to"));
  for (const n of nodes) if (state.get(n.id) === "unvisited") visit(n.id);
  steps.push(
    snap(
      null,
      cyclic
        ? "Graph has a cycle — no valid topological order exists"
        : `Topological order: ${order.map((id) => label.get(id)).join(" → ")}`,
    ),
  );
  return steps;
}

// ---------- Binary-search-tree lookup (follows the ordering invariant) ----------

export function bstSearch(nodes: RFNode[], edges: Edge[], startId: string): AlgoStep[] {
  const label = new Map(nodes.map((n) => [n.id, labelOf(n)]));
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const children = childrenMap(edges); // sorted by port name → find by "left"/"right"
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

// ---------- Dynamic programming (renders a DP table alongside the canvas) ----------

/** Weighted independent set on a path (a left-to-right row of numeric weights). */
export function weightedIndependentSet(nodes: RFNode[]): AlgoStep[] {
  const { ids, vals } = arrayFrom(nodes);
  const n = ids.length;
  const label = new Map(nodes.map((nd) => [nd.id, labelOf(nd)]));
  const vlabel = (i: number) => label.get(ids[i]) ?? `v${i + 1}`;
  const empty = emptyStep();
  if (n < 1) return needInput("Need at least one numeric node (a path of weights)");

  const w = vals;
  const A = new Array<number>(n + 1).fill(0);
  const colHeaders = ["∅", ...ids.map((_, i) => vlabel(i))];
  const steps: AlgoStep[] = [];

  const mkTable = (filledUpto: number, active?: number, deps: number[] = [], chosen?: Set<number>): DpTable => {
    const aRow: DpCell[] = [];
    for (let c = 0; c <= n; c++) {
      const state: DpCellState | undefined = c === active ? "active" : deps.includes(c) ? "dep" : undefined;
      aRow.push({ text: c <= filledUpto ? String(A[c]) : "", state });
    }
    const wRow: DpCell[] = colHeaders.map((_, c) => ({
      text: c === 0 ? "" : String(w[c - 1]),
      state: chosen && c >= 1 && chosen.has(c - 1) ? "path" : undefined,
    }));
    return {
      caption: "Weighted independent set — A[i] = max( A[i−1], A[i−2] + wᵢ )",
      cornerLabel: "prefix",
      colHeaders,
      rowHeaders: ["weight", "A"],
      rows: [wRow, aRow],
    };
  };
  const nodeStates = (current?: number, chosen?: Set<number>): Record<string, NodeVizState> => {
    const st: Record<string, NodeVizState> = {};
    ids.forEach((id, i) => (st[id] = chosen?.has(i) ? "visited" : "unvisited"));
    if (current != null) st[ids[current]] = "current";
    return st;
  };
  const push = (note: string, table: DpTable, current?: number, chosen?: Set<number>) =>
    steps.push({ ...empty, states: nodeStates(current, chosen), note, table });

  A[0] = 0;
  push("Base case: A[0] = 0 for the empty prefix", mkTable(0, 0));
  if (n >= 1) {
    A[1] = w[0];
    push(`A[1] = weight of ${vlabel(0)} = ${w[0]}`, mkTable(1, 1, [0]), 0);
  }
  for (let i = 2; i <= n; i++) {
    const excl = A[i - 1];
    const incl = A[i - 2] + w[i - 1];
    A[i] = Math.max(excl, incl);
    push(
      `A[${i}] = max( A[${i - 1}]=${excl}, A[${i - 2}]+${w[i - 1]}=${incl} ) = ${A[i]}`,
      mkTable(i, i, [i - 1, i - 2]),
      i - 1,
    );
  }

  const chosen = new Set<number>();
  let i = n;
  while (i >= 1) {
    const incl = (i >= 2 ? A[i - 2] : 0) + w[i - 1];
    const excl = A[i - 1];
    if (incl > excl) {
      chosen.add(i - 1);
      i -= 2;
    } else {
      i -= 1;
    }
  }
  const names = [...chosen].sort((a, b) => a - b).map(vlabel).join(", ");
  push(`Trace back the choices: pick {${names}} for total weight ${A[n]}`, mkTable(n, undefined, [], chosen), undefined, chosen);
  return steps;
}

/** Floyd–Warshall all-pairs shortest paths on a weighted graph (edge labels = weights). */
export function floydWarshall(nodes: RFNode[], edges: Edge[]): AlgoStep[] {
  const n = nodes.length;
  const empty = emptyStep();
  if (n < 1) return needInput("Add some graph vertices first");

  const idx = new Map(nodes.map((nd, i) => [nd.id, i]));
  const heads = nodes.map((nd) => labelOf(nd));
  const INF = Infinity;
  const D = Array.from({ length: n }, () => new Array<number>(n).fill(INF));
  for (let i = 0; i < n; i++) D[i][i] = 0;
  for (const e of edges) {
    const u = idx.get(e.source)!;
    const v = idx.get(e.target)!;
    const w = weightOf(e);
    D[u][v] = Math.min(D[u][v], w);
    if (!e.markerEnd) D[v][u] = Math.min(D[v][u], w);
  }
  const fmt = (x: number) => (x === INF ? "∞" : String(x));

  const steps: AlgoStep[] = [];
  const mkTable = (
    caption: string,
    active?: [number, number],
    deps: [number, number][] = [],
    k?: number,
  ): DpTable => {
    const rows: DpCell[][] = [];
    for (let i = 0; i < n; i++) {
      const row: DpCell[] = [];
      for (let j = 0; j < n; j++) {
        let state: DpCellState | undefined;
        if (active && active[0] === i && active[1] === j) state = "active";
        else if (deps.some((d) => d[0] === i && d[1] === j)) state = "dep";
        else if (k != null && (i === k || j === k)) state = "pivot";
        row.push({ text: fmt(D[i][j]), state });
      }
      rows.push(row);
    }
    return { caption, cornerLabel: "i \\ j", colHeaders: heads, rowHeaders: heads, rows };
  };
  const nodeStates = (k?: number): Record<string, NodeVizState> => {
    const st: Record<string, NodeVizState> = {};
    nodes.forEach((nd, i) => (st[nd.id] = k === i ? "current" : "unvisited"));
    return st;
  };
  const push = (note: string, table: DpTable, k?: number) =>
    steps.push({ ...empty, states: nodeStates(k), note, table });

  push("Initial distances — direct edges, 0 on the diagonal, ∞ elsewhere", mkTable("Floyd–Warshall — no intermediate vertices allowed yet"));
  for (let k = 0; k < n; k++) {
    push(`Allow ${heads[k]} as an intermediate vertex (its row & column are the pivots)`, mkTable(`Intermediates so far: {${heads.slice(0, k + 1).join(", ")}}`, undefined, [], k), k);
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        if (D[i][k] === INF || D[k][j] === INF) continue;
        const nd = D[i][k] + D[k][j];
        if (nd < D[i][j]) {
          D[i][j] = nd;
          push(
            `${heads[i]}→${heads[j]} via ${heads[k]}: ${fmt(D[i][k])} + ${fmt(D[k][j])} = ${nd} (improves)`,
            mkTable(`Relax paths through ${heads[k]}`, [i, j], [[i, k], [k, j]], k),
            k,
          );
        }
      }
    }
  }
  let neg = false;
  for (let i = 0; i < n; i++) if (D[i][i] < 0) neg = true;
  push(
    neg ? "Negative cycle detected — a diagonal entry dropped below 0" : "Done — every cell is a shortest-path distance",
    mkTable("Final all-pairs shortest paths"),
  );
  return steps;
}

/** 0/1 knapsack — items carry numeric `weight` + `value`; one node carries `capacity`. */
export function knapsack(nodes: RFNode[]): AlgoStep[] {
  const empty = emptyStep();
  const items = nodes
    .filter((n) => typeof n.data.values.weight === "number" && typeof n.data.values.value === "number")
    .sort((a, b) => a.position.x - b.position.x);
  const capNode = nodes.find((n) => typeof n.data.values.capacity === "number");
  const W = capNode ? (capNode.data.values.capacity as number) : 0;
  const n = items.length;
  if (n < 1 || W < 1) return needInput("Need item nodes (with weight + value) and a node with a capacity");

  const wt = items.map((it) => it.data.values.weight as number);
  const val = items.map((it) => it.data.values.value as number);
  const name = items.map((it, i) => labelOf(it) || `#${i + 1}`);
  const K = Array.from({ length: n + 1 }, () => new Array<number>(W + 1).fill(0));
  const steps: AlgoStep[] = [];
  const colHeaders = Array.from({ length: W + 1 }, (_, w) => String(w));
  const rowHeaders = ["∅", ...name.map((nm, i) => `${nm} (w${wt[i]},v${val[i]})`)];

  const mkTable = (
    filledRow: number,
    active?: [number, number],
    deps: [number, number][] = [],
    pathCells?: [number, number][],
  ): DpTable => {
    const rows: DpCell[][] = [];
    for (let i = 0; i <= n; i++) {
      const row: DpCell[] = [];
      for (let w = 0; w <= W; w++) {
        let state: DpCellState | undefined;
        if (active && active[0] === i && active[1] === w) state = "active";
        else if (deps.some((d) => d[0] === i && d[1] === w)) state = "dep";
        else if (pathCells?.some((p) => p[0] === i && p[1] === w)) state = "path";
        const filled = i === 0 || i < filledRow || (i === filledRow && active !== undefined && w <= active[1]);
        row.push({ text: filled ? String(K[i][w]) : "", state });
      }
      rows.push(row);
    }
    return { caption: `0/1 knapsack, capacity ${W} — K[i][w] = max( K[i−1][w], K[i−1][w−wᵢ] + vᵢ )`, cornerLabel: "item \\ w", colHeaders, rowHeaders, rows };
  };
  const nodeStates = (current?: number, chosen?: Set<number>): Record<string, NodeVizState> => {
    const st: Record<string, NodeVizState> = {};
    items.forEach((it, i) => (st[it.id] = chosen?.has(i) ? "visited" : "unvisited"));
    if (current != null && current >= 1) st[items[current - 1].id] = "current";
    return st;
  };
  const push = (note: string, table: DpTable, current?: number, chosen?: Set<number>) =>
    steps.push({ ...empty, states: nodeStates(current, chosen), note, table });

  push(`Base row: with no items, every capacity holds value 0`, mkTable(1));
  for (let i = 1; i <= n; i++) {
    for (let w = 1; w <= W; w++) {
      const without = K[i - 1][w];
      if (wt[i - 1] <= w) {
        const withIt = K[i - 1][w - wt[i - 1]] + val[i - 1];
        K[i][w] = Math.max(without, withIt);
        const deps: [number, number][] = [[i - 1, w], [i - 1, w - wt[i - 1]]];
        push(
          `${name[i - 1]} fits in ${w}: max( skip=${without}, take=${K[i - 1][w - wt[i - 1]]}+${val[i - 1]}=${withIt} ) = ${K[i][w]}`,
          mkTable(i, [i, w], deps),
          i,
        );
      } else {
        K[i][w] = without;
        push(`${name[i - 1]} (w${wt[i - 1]}) too heavy for ${w} — copy K[${i - 1}][${w}] = ${without}`, mkTable(i, [i, w], [[i - 1, w]]), i);
      }
    }
  }

  // Reconstruct which items are taken.
  const chosen = new Set<number>();
  const pathCells: [number, number][] = [];
  let w = W;
  for (let i = n; i >= 1; i--) {
    pathCells.push([i, w]);
    if (K[i][w] !== K[i - 1][w]) {
      chosen.add(i - 1);
      w -= wt[i - 1];
    }
  }
  const picked = [...chosen].sort((a, b) => a - b).map((i) => name[i]).join(", ") || "nothing";
  push(`Best value ${K[n][W]} — take { ${picked} }`, mkTable(n + 1, undefined, [], pathCells), undefined, chosen);
  return steps;
}

/** Needleman–Wunsch global sequence alignment on two nodes carrying a `seq` string. */
export function sequenceAlignment(nodes: RFNode[]): AlgoStep[] {
  const empty = emptyStep();
  const seqNodes = nodes
    .filter((n) => typeof n.data.values.seq === "string" && (n.data.values.seq as string).length > 0)
    .sort((a, b) => a.position.y - b.position.y || a.position.x - b.position.x);
  if (seqNodes.length < 2) return needInput("Need two nodes each carrying a non-empty `seq` string");

  const GAP = 2; // penalty for a gap
  const MIS = 1; // penalty for a mismatch (match = 0)
  const s1 = (seqNodes[0].data.values.seq as string).toUpperCase();
  const s2 = (seqNodes[1].data.values.seq as string).toUpperCase();
  const m = s1.length;
  const k = s2.length;
  const D = Array.from({ length: m + 1 }, () => new Array<number>(k + 1).fill(0));
  for (let i = 0; i <= m; i++) D[i][0] = i * GAP;
  for (let j = 0; j <= k; j++) D[0][j] = j * GAP;

  const colHeaders = ["∅", ...s2.split("")];
  const rowHeaders = ["∅", ...s1.split("")];
  const steps: AlgoStep[] = [];
  const mkTable = (
    filledUpto: number,
    active?: [number, number],
    deps: [number, number][] = [],
    pathCells?: [number, number][],
  ): DpTable => {
    const rows: DpCell[][] = [];
    for (let i = 0; i <= m; i++) {
      const row: DpCell[] = [];
      for (let j = 0; j <= k; j++) {
        let state: DpCellState | undefined;
        if (active && active[0] === i && active[1] === j) state = "active";
        else if (deps.some((d) => d[0] === i && d[1] === j)) state = "dep";
        else if (pathCells?.some((p) => p[0] === i && p[1] === j)) state = "path";
        const filled = i * (k + 1) + j <= filledUpto || i === 0 || j === 0;
        row.push({ text: filled ? String(D[i][j]) : "", state });
      }
      rows.push(row);
    }
    return {
      caption: `Needleman–Wunsch (gap ${GAP}, mismatch ${MIS}) — align ${s1} vs ${s2}`,
      cornerLabel: "",
      colHeaders,
      rowHeaders,
      rows,
    };
  };
  const push = (note: string, table: DpTable) => steps.push({ ...empty, states: {}, note, table });

  push(`Base row & column: aligning against gaps costs GAP (${GAP}) per character`, mkTable(-1));
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= k; j++) {
      const cost = s1[i - 1] === s2[j - 1] ? 0 : MIS;
      const diag = D[i - 1][j - 1] + cost;
      const up = D[i - 1][j] + GAP;
      const left = D[i][j - 1] + GAP;
      D[i][j] = Math.min(diag, up, left);
      const kind = s1[i - 1] === s2[j - 1] ? "match" : "mismatch";
      push(
        `${s1[i - 1]} vs ${s2[j - 1]} (${kind}): min( ↖${diag}, ↑${up}, ←${left} ) = ${D[i][j]}`,
        mkTable(i * (k + 1) + j, [i, j], [[i - 1, j - 1], [i - 1, j], [i, j - 1]]),
      );
    }
  }

  // Traceback the optimal alignment path.
  const pathCells: [number, number][] = [];
  let a1 = "";
  let a2 = "";
  let i = m;
  let j = k;
  while (i > 0 || j > 0) {
    pathCells.push([i, j]);
    const cost = i > 0 && j > 0 && s1[i - 1] === s2[j - 1] ? 0 : MIS;
    if (i > 0 && j > 0 && D[i][j] === D[i - 1][j - 1] + cost) {
      a1 = s1[i - 1] + a1;
      a2 = s2[j - 1] + a2;
      i--;
      j--;
    } else if (i > 0 && D[i][j] === D[i - 1][j] + GAP) {
      a1 = s1[i - 1] + a1;
      a2 = "-" + a2;
      i--;
    } else {
      a1 = "-" + a1;
      a2 = s2[j - 1] + a2;
      j--;
    }
  }
  pathCells.push([0, 0]);
  push(`Optimal alignment (cost ${D[m][k]}):  ${a1} / ${a2}`, mkTable((m + 1) * (k + 1), undefined, [], pathCells));
  return steps;
}

/** Optimal binary search tree — a row of numeric nodes are the key access frequencies. */
export function optimalBST(nodes: RFNode[]): AlgoStep[] {
  const { ids, vals } = arrayFrom(nodes);
  const n = ids.length;
  const label = new Map(nodes.map((nd) => [nd.id, labelOf(nd)]));
  const key = (i: number) => label.get(ids[i]) ?? `k${i + 1}`;
  const empty = emptyStep();
  if (n < 1) return needInput("Need at least one numeric node (key frequencies)");

  const p = vals;
  const e = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  const root = Array.from({ length: n }, () => new Array<number>(n).fill(-1));
  const pre = [0];
  for (let i = 0; i < n; i++) pre.push(pre[i] + p[i]);
  const W = (i: number, j: number) => pre[j + 1] - pre[i];
  const done = new Set<string>();
  const heads = ids.map((_, i) => key(i));
  const steps: AlgoStep[] = [];

  const mkTable = (active?: [number, number], deps: [number, number][] = []): DpTable => {
    const rows: DpCell[][] = [];
    for (let i = 0; i < n; i++) {
      const row: DpCell[] = [];
      for (let j = 0; j < n; j++) {
        let state: DpCellState | undefined;
        if (active && active[0] === i && active[1] === j) state = "active";
        else if (deps.some((d) => d[0] === i && d[1] === j)) state = "dep";
        row.push({ text: i > j ? "·" : done.has(`${i},${j}`) ? String(e[i][j]) : "", state });
      }
      rows.push(row);
    }
    return {
      caption: "Optimal BST — e[i][j] = minᵣ ( e[i][r−1] + e[r+1][j] ) + W[i][j]",
      cornerLabel: "i \\ j",
      colHeaders: heads,
      rowHeaders: heads,
      rows,
    };
  };
  const push = (note: string, table: DpTable) => steps.push({ ...empty, states: {}, note, table });

  for (let i = 0; i < n; i++) {
    e[i][i] = p[i];
    root[i][i] = i;
    done.add(`${i},${i}`);
  }
  push("Base case: a single key i costs its own frequency", mkTable());
  for (let len = 2; len <= n; len++) {
    for (let i = 0; i + len - 1 < n; i++) {
      const j = i + len - 1;
      let best = Infinity;
      let br = i;
      for (let r = i; r <= j; r++) {
        const left = r > i ? e[i][r - 1] : 0;
        const right = r < j ? e[r + 1][j] : 0;
        if (left + right < best) {
          best = left + right;
          br = r;
        }
      }
      e[i][j] = best + W(i, j);
      root[i][j] = br;
      done.add(`${i},${j}`);
      const deps: [number, number][] = [];
      if (br > i) deps.push([i, br - 1]);
      if (br < j) deps.push([br + 1, j]);
      push(
        `Keys ${key(i)}..${key(j)}: best root ${key(br)} → ${best} + weight ${W(i, j)} = ${e[i][j]}`,
        mkTable([i, j], deps),
      );
    }
  }
  push(`Optimal BST cost = ${e[0][n - 1]} with ${key(root[0][n - 1])} at the root`, mkTable([0, n - 1]));
  return steps;
}

// ---------- Greedy: interval scheduling, Huffman coding, union–find ----------

/** Earliest-finish-time interval scheduling on nodes carrying numeric `start` + `finish`. */
export function intervalScheduling(nodes: RFNode[]): AlgoStep[] {
  const empty = emptyStep();
  const items = nodes
    .filter((n) => typeof n.data.values.start === "number" && typeof n.data.values.finish === "number")
    .sort((a, b) => (a.data.values.finish as number) - (b.data.values.finish as number) || (a.data.values.start as number) - (b.data.values.start as number));
  if (items.length < 1) return needInput("Need interval nodes carrying `start` + `finish`");

  const label = new Map(nodes.map((n) => [n.id, labelOf(n)]));
  const chosen = new Set<string>();
  const rejected = new Set<string>();
  const steps: AlgoStep[] = [];
  const snap = (current: string | null, note: string): AlgoStep => {
    const states: Record<string, NodeVizState> = {};
    for (const n of nodes) states[n.id] = chosen.has(n.id) ? "visited" : rejected.has(n.id) ? "frontier" : "unvisited";
    if (current) states[current] = "current";
    return { ...empty, states, note, frontier: [...chosen].map((id) => label.get(id)!), frontierLabel: "Chosen" };
  };

  steps.push(snap(null, "Sort by finish time, then greedily keep each interval that starts after the last kept one"));
  let last = -Infinity;
  for (const it of items) {
    const s = it.data.values.start as number;
    const f = it.data.values.finish as number;
    if (s >= last) {
      const prevFinish = last;
      chosen.add(it.id);
      last = f;
      const threshold = prevFinish === -Infinity ? "the start" : String(prevFinish);
      steps.push(snap(it.id, `${label.get(it.id)} [${s},${f}] starts ≥ ${threshold} — keep it (finish now ${f})`));
    } else {
      rejected.add(it.id);
      steps.push(snap(it.id, `${label.get(it.id)} [${s},${f}] overlaps the last kept interval — skip`));
    }
  }
  steps.push(snap(null, `Done — kept ${chosen.size} non-overlapping intervals`));
  return steps;
}

/** Huffman coding — leaf nodes carry a numeric frequency (`value`); codes appear as badges. */
export function huffman(nodes: RFNode[]): AlgoStep[] {
  const { ids, vals } = arrayFrom(nodes);
  const n = ids.length;
  const label = new Map(nodes.map((nd) => [nd.id, labelOf(nd)]));
  const empty = emptyStep();
  if (n < 2) return needInput("Need at least two numeric nodes (symbol frequencies)");

  const code = ids.map(() => "");
  interface Tree {
    weight: number;
    members: number[];
    root: string; // a representative symbol label, for the forest display
  }
  let forest: Tree[] = ids.map((_, i) => ({ weight: vals[i], members: [i], root: label.get(ids[i])! }));
  const steps: AlgoStep[] = [];
  const snap = (active: number[], note: string, final = false): AlgoStep => {
    const states: Record<string, NodeVizState> = {};
    const badges: Record<string, string> = {};
    ids.forEach((id, i) => {
      states[id] = final ? "visited" : active.includes(i) ? "current" : "unvisited";
      if (code[i]) badges[id] = code[i];
    });
    const forestView = forest.slice().sort((a, b) => a.weight - b.weight).map((t) => `${t.root}:${t.weight}`);
    return { ...empty, states, badges, note, frontier: forestView, frontierLabel: "forest (weights)" };
  };

  steps.push(snap([], "Start with every symbol as its own tree; repeatedly merge the two lightest"));
  while (forest.length > 1) {
    forest.sort((a, b) => a.weight - b.weight);
    const a = forest.shift()!;
    const b = forest.shift()!;
    for (const m of a.members) code[m] = "0" + code[m];
    for (const m of b.members) code[m] = "1" + code[m];
    const merged: Tree = { weight: a.weight + b.weight, members: [...a.members, ...b.members], root: a.root };
    forest.push(merged);
    steps.push(snap([...a.members, ...b.members], `Merge ${a.root}(${a.weight}) + ${b.root}(${b.weight}) = ${merged.weight}; prepend 0 to the first, 1 to the second`));
  }
  const table: string[] = ids.map((id, i) => `${label.get(id)}=${code[i]}`);
  steps.push(snap([], `Codes: ${table.join(", ")}`, true));
  return steps;
}

/** Union–Find (union by rank + path compression) over a graph's edges, treated as a union sequence. */
export function unionFind(nodes: RFNode[], edges: Edge[]): AlgoStep[] {
  const empty = emptyStep();
  if (nodes.length < 1) return needInput("Add some nodes and edges first");
  const label = new Map(nodes.map((n) => [n.id, labelOf(n)]));
  const parent = new Map(nodes.map((n) => [n.id, n.id]));
  const rank = new Map(nodes.map((n) => [n.id, 0]));
  const tree = new Set<string>();
  const rejected = new Set<string>();
  const steps: AlgoStep[] = [];

  const find = (x: string, compressed: string[]): string => {
    let r = x;
    while (parent.get(r) !== r) r = parent.get(r)!;
    while (parent.get(x) !== r) {
      compressed.push(x);
      const nxt = parent.get(x)!;
      parent.set(x, r);
      x = nxt;
    }
    return r;
  };
  // Read-only root lookup for the badges — must NOT compress, or it would flatten
  // every path before the next real find() and hide the path-compression steps.
  const rootOf = (x: string): string => {
    while (parent.get(x) !== x) x = parent.get(x)!;
    return x;
  };
  const snap = (active: string[], note: string, edgeId: string | null = null): AlgoStep => {
    const states: Record<string, NodeVizState> = {};
    const badges: Record<string, string> = {};
    for (const n of nodes) {
      badges[n.id] = `→${label.get(rootOf(n.id))}`;
      states[n.id] = active.includes(n.id) ? "current" : "visited";
    }
    const edgeStates: Record<string, EdgeVizState> = {};
    for (const id of tree) edgeStates[id] = "tree";
    for (const id of rejected) edgeStates[id] = "rejected";
    if (edgeId && !tree.has(edgeId) && !rejected.has(edgeId)) edgeStates[edgeId] = "candidate";
    return { ...empty, states, badges, edgeStates, note };
  };

  steps.push(snap([], "Each element starts in its own set; badges point to the set's root"));
  for (const e of edges) {
    const compressed: string[] = [];
    const ru = find(e.source, compressed);
    const rv = find(e.target, compressed);
    const note0 = compressed.length ? ` (path-compressed ${compressed.map((c) => label.get(c)).join(", ")})` : "";
    if (ru === rv) {
      rejected.add(e.id);
      steps.push(snap([e.source, e.target], `union(${label.get(e.source)}, ${label.get(e.target)}): same set already${note0}`, e.id));
    } else {
      // union by rank
      const rru = rank.get(ru)!;
      const rrv = rank.get(rv)!;
      if (rru < rrv) parent.set(ru, rv);
      else if (rru > rrv) parent.set(rv, ru);
      else {
        parent.set(rv, ru);
        rank.set(ru, rru + 1);
      }
      tree.add(e.id);
      steps.push(snap([e.source, e.target], `union(${label.get(e.source)}, ${label.get(e.target)}): link by rank${note0}`, e.id));
    }
  }
  const roots = new Set(nodes.map((n) => rootOf(n.id)));
  steps.push(snap([], `Done — ${roots.size} disjoint set${roots.size === 1 ? "" : "s"} remain`));
  return steps;
}

// ---------- Randomized & NP-hard: min-cut, vertex cover, max cut ----------

/** Undirected edge list (each edge once, with its id). */
function undirectedEdges(edges: Edge[]): { a: string; b: string; id: string }[] {
  return edges.map((e) => ({ a: e.source, b: e.target, id: e.id }));
}

/** 2-approximation for minimum vertex cover: cover both ends of any uncovered edge. */
export function vertexCover(nodes: RFNode[], edges: Edge[]): AlgoStep[] {
  const empty = emptyStep();
  const label = new Map(nodes.map((n) => [n.id, labelOf(n)]));
  const es = undirectedEdges(edges);
  const cover = new Set<string>();
  const steps: AlgoStep[] = [];
  const snap = (active: string[], note: string, candidate: string | null = null): AlgoStep => {
    const states: Record<string, NodeVizState> = {};
    for (const n of nodes) states[n.id] = cover.has(n.id) ? "visited" : "unvisited";
    for (const id of active) states[id] = "current";
    const edgeStates: Record<string, EdgeVizState> = {};
    for (const e of es) if (cover.has(e.a) || cover.has(e.b)) edgeStates[e.id] = "tree";
    if (candidate) edgeStates[candidate] = "candidate";
    return { ...empty, states, edgeStates, note, frontier: [...cover].map((id) => label.get(id)!), frontierLabel: "Cover" };
  };

  steps.push(snap([], "Repeatedly take any still-uncovered edge and add BOTH its endpoints to the cover"));
  for (const e of es) {
    if (cover.has(e.a) || cover.has(e.b)) continue; // already covered
    steps.push(snap([], `Edge ${label.get(e.a)}–${label.get(e.b)} is uncovered — pick it`, e.id));
    cover.add(e.a);
    cover.add(e.b);
    steps.push(snap([e.a, e.b], `Add ${label.get(e.a)} and ${label.get(e.b)} to the cover`, e.id));
  }
  steps.push(snap([], `Vertex cover of size ${cover.size} (≤ 2× the optimum)`));
  return steps;
}

/** Local search for maximum cut: flip any vertex that increases the number of cut edges. */
export function maxCutLocalSearch(nodes: RFNode[], edges: Edge[]): AlgoStep[] {
  const empty = emptyStep();
  const label = new Map(nodes.map((n) => [n.id, labelOf(n)]));
  const es = undirectedEdges(edges);
  const adj = new Map<string, string[]>();
  for (const e of es) {
    if (!adj.has(e.a)) adj.set(e.a, []);
    if (!adj.has(e.b)) adj.set(e.b, []);
    adj.get(e.a)!.push(e.b);
    adj.get(e.b)!.push(e.a);
  }
  const side = new Map(nodes.map((n, i) => [n.id, i % 2 === 1])); // start with an alternating split
  const cutSize = () => es.filter((e) => side.get(e.a) !== side.get(e.b)).length;

  const steps: AlgoStep[] = [];
  const snap = (active: string | null, note: string): AlgoStep => {
    const states: Record<string, NodeVizState> = {};
    const badges: Record<string, string> = {};
    for (const n of nodes) {
      states[n.id] = side.get(n.id) ? "visited" : "frontier";
      badges[n.id] = side.get(n.id) ? "B" : "A";
    }
    if (active) states[active] = "current";
    const edgeStates: Record<string, EdgeVizState> = {};
    for (const e of es) if (side.get(e.a) !== side.get(e.b)) edgeStates[e.id] = "tree";
    return { ...empty, states, badges, edgeStates, note, frontier: [`cut = ${cutSize()}`], frontierLabel: "" };
  };

  steps.push(snap(null, `Start with an arbitrary A/B split — cut = ${cutSize()} edges`));
  let improved = true;
  let guard = 0;
  while (improved && guard++ < nodes.length * nodes.length) {
    improved = false;
    for (const n of nodes) {
      const nb = adj.get(n.id) ?? [];
      const same = nb.filter((v) => side.get(v) === side.get(n.id)).length;
      const other = nb.length - same;
      if (same > other) {
        side.set(n.id, !side.get(n.id));
        improved = true;
        steps.push(snap(n.id, `Flip ${label.get(n.id)} (${same} same-side vs ${other} across) — cut rises to ${cutSize()}`));
      }
    }
  }
  steps.push(snap(null, `Local optimum — cut = ${cutSize()} edges (no single flip improves it)`));
  return steps;
}

/** Karger's randomized min-cut via repeated random edge contraction. */
export function kargerMinCut(nodes: RFNode[], edges: Edge[]): AlgoStep[] {
  const empty = emptyStep();
  const label = new Map(nodes.map((n) => [n.id, labelOf(n)]));
  const es = undirectedEdges(edges);
  if (nodes.length < 2 || es.length < 1) return needInput("Need a connected undirected graph");

  // Union–find to model contraction (each super-node keeps a representative label).
  const parent = new Map(nodes.map((n) => [n.id, n.id]));
  const find = (x: string): string => {
    while (parent.get(x) !== x) {
      parent.set(x, parent.get(parent.get(x)!)!);
      x = parent.get(x)!;
    }
    return x;
  };
  let supers = nodes.length;
  const steps: AlgoStep[] = [];
  const snap = (active: string[], note: string, candidate: string | null = null): AlgoStep => {
    const roots = [...new Set(nodes.map((n) => find(n.id)))];
    const groupIndex = new Map(roots.map((r, i) => [r, i]));
    const states: Record<string, NodeVizState> = {};
    const badges: Record<string, string> = {};
    for (const n of nodes) {
      const gi = groupIndex.get(find(n.id))!;
      states[n.id] = supers <= 2 ? (gi === 0 ? "frontier" : "visited") : "unvisited";
      badges[n.id] = label.get(find(n.id))!;
    }
    for (const id of active) states[id] = "current";
    const edgeStates: Record<string, EdgeVizState> = {};
    for (const e of es) {
      if (find(e.a) === find(e.b)) edgeStates[e.id] = "rejected"; // absorbed inside a super-node
      else if (supers <= 2) edgeStates[e.id] = "tree"; // remaining crossing edges = the cut
    }
    if (candidate) edgeStates[candidate] = "candidate";
    return { ...empty, states, badges, edgeStates, note };
  };

  steps.push(snap([], "Karger's algorithm: contract a random edge until two super-nodes remain"));
  // Uniform (Fisher–Yates) shuffle, then contract in that order, skipping self-loops.
  const order = es.slice();
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  for (const e of order) {
    if (supers <= 2) break;
    if (find(e.a) === find(e.b)) continue;
    steps.push(snap([e.a, e.b], `Contract ${label.get(find(e.a))}–${label.get(find(e.b))}`, e.id));
    parent.set(find(e.a), find(e.b));
    supers--;
    steps.push(snap([], `Merged — ${supers} super-nodes left`));
  }
  const cut = es.filter((e) => find(e.a) !== find(e.b)).length;
  steps.push(snap([], `Cut found: ${cut} edge${cut === 1 ? "" : "s"} between the two groups (randomized — re-run for other cuts)`));
  return steps;
}

// ---------- Hashing: open-addressing hash table, Bloom filter (reuse the DP grid) ----------

/** Hash table with linear probing; keys come from a row of numeric nodes. */
export function hashTableProbing(nodes: RFNode[]): AlgoStep[] {
  const { vals } = arrayFrom(nodes);
  const empty = emptyStep();
  if (vals.length < 1) return needInput("Need a row of numeric nodes to use as keys");

  const m = 7;
  const slots: (number | null)[] = new Array(m).fill(null);
  const colHeaders = Array.from({ length: m }, (_, i) => String(i));
  const steps: AlgoStep[] = [];
  const mkTable = (caption: string, active?: number, probed: number[] = []): DpTable => {
    const row: DpCell[] = slots.map((v, i) => ({
      text: v === null ? "" : String(v),
      state: i === active ? "active" : probed.includes(i) ? "dep" : undefined,
    }));
    return { caption, cornerLabel: "", colHeaders, rowHeaders: ["slot"], rows: [row] };
  };
  const push = (note: string, table: DpTable) => steps.push({ ...empty, states: {}, note, table });

  push(`Hash table with ${m} slots, h(k) = k mod ${m}, linear probing on collision`, mkTable("Empty table"));
  for (const key of vals) {
    const h0 = ((key % m) + m) % m;
    const probed: number[] = [];
    let i = h0;
    let placed = false;
    for (let step = 0; step < m; step++) {
      if (slots[i] === null) {
        slots[i] = key;
        push(`Insert ${key}: h=${h0}${probed.length ? `, probed ${probed.join("→")}` : ""} → slot ${i}`, mkTable(`Inserted ${key}`, i, probed));
        placed = true;
        break;
      }
      probed.push(i);
      push(`Insert ${key}: slot ${i} is taken (${slots[i]}) — probe next`, mkTable(`Probing for ${key}`, undefined, probed));
      i = (i + 1) % m;
    }
    if (!placed) push(`Table is full — cannot insert ${key}`, mkTable("Full"));
  }
  push("All keys inserted", mkTable("Final hash table"));
  return steps;
}

/** Bloom filter — insert a row of numeric keys, then test membership. */
export function bloomFilter(nodes: RFNode[]): AlgoStep[] {
  const { vals } = arrayFrom(nodes);
  const empty = emptyStep();
  if (vals.length < 1) return needInput("Need a row of numeric nodes to use as keys");

  const m = 13;
  const hashes = [(x: number) => (2 * x + 3) % m, (x: number) => (3 * x + 7) % m, (x: number) => (5 * x + 1) % m];
  const bits = new Array<number>(m).fill(0);
  const colHeaders = Array.from({ length: m }, (_, i) => String(i));
  const steps: AlgoStep[] = [];
  const idxOf = (x: number) => hashes.map((h) => ((h(x) % m) + m) % m);
  const mkTable = (caption: string, active: number[] = [], dep: number[] = []): DpTable => {
    const row: DpCell[] = bits.map((b, i) => ({
      text: String(b),
      state: active.includes(i) ? "active" : dep.includes(i) ? "dep" : undefined,
    }));
    return { caption, cornerLabel: "", colHeaders, rowHeaders: ["bit"], rows: [row] };
  };
  const push = (note: string, table: DpTable) => steps.push({ ...empty, states: {}, note, table });

  push(`Bloom filter: ${m} bits, ${hashes.length} hash functions`, mkTable("All bits 0"));
  for (const key of vals) {
    const at = idxOf(key);
    for (const b of at) bits[b] = 1;
    push(`Insert ${key} → set bits {${at.join(", ")}}`, mkTable(`Inserted ${key}`, at));
  }
  // Membership tests: one present key, one likely-absent value.
  const present = vals[0];
  const at1 = idxOf(present);
  push(`Query ${present}: bits {${at1.join(", ")}} are all 1 → possibly present`, mkTable(`Query ${present}`, [], at1));
  const absent = Math.max(...vals) + 100;
  const at2 = idxOf(absent);
  const allSet = at2.every((b) => bits[b] === 1);
  push(
    allSet
      ? `Query ${absent}: bits {${at2.join(", ")}} happen to all be 1 → false positive (never inserted!)`
      : `Query ${absent}: a bit in {${at2.join(", ")}} is 0 → definitely absent`,
    mkTable(`Query ${absent}`, [], at2),
  );
  return steps;
}

// ---------- Structural tree animations (the algorithm builds/rewires its own graph) ----------

interface TNode {
  id: string;
  val: number | string;
  label?: string;
  left: TNode | null;
  right: TNode | null;
}

/** In-order x, depth-based y — a tidy, non-overlapping binary-tree layout. */
function layoutTree(roots: TNode[]): Map<string, { x: number; y: number }> {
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

function treeGraph(roots: TNode[], codeEdges = false): StepGraph {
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

/** Build a binary search tree by inserting a row of numeric nodes one at a time. */
export function bstInsert(nodes: RFNode[]): AlgoStep[] {
  const { vals } = arrayFrom(nodes);
  const empty = emptyStep();
  if (vals.length < 1) return needInput("Need a row of numeric nodes to insert");

  let root: TNode | null = null;
  let counter = 0;
  const steps: AlgoStep[] = [];
  const snap = (current: string | null, visited: Set<string>, note: string) => {
    const roots = root ? [root] : [];
    const g = treeGraph(roots);
    const states: Record<string, NodeVizState> = {};
    for (const id of visited) states[id] = "visited";
    if (current) states[current] = "current";
    steps.push({ ...empty, states, note, graph: g });
  };

  for (const v of vals) {
    if (!root) {
      root = { id: `t${counter++}`, val: v, left: null, right: null };
      snap(root.id, new Set(), `Insert ${v} as the root`);
      continue;
    }
    const visited = new Set<string>();
    let cur: TNode = root;
    for (;;) {
      visited.add(cur.id);
      snap(cur.id, visited, `Insert ${v}: compare with ${cur.val}`);
      if (v < (cur.val as number)) {
        if (cur.left) {
          cur = cur.left;
        } else {
          cur.left = { id: `t${counter++}`, val: v, left: null, right: null };
          snap(cur.left.id, visited, `${v} < ${cur.val} → new left child`);
          break;
        }
      } else if (cur.right) {
        cur = cur.right;
      } else {
        cur.right = { id: `t${counter++}`, val: v, left: null, right: null };
        snap(cur.right.id, visited, `${v} ≥ ${cur.val} → new right child`);
        break;
      }
    }
  }
  snap(null, new Set(), `Done — BST built from ${vals.join(", ")}`);
  return steps;
}

/** Right-rotate at the root of a loaded binary tree (e.g. the Binary Tree example). */
export function treeRotation(nodes: RFNode[], edges: Edge[]): AlgoStep[] {
  const empty = emptyStep();
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const targets = new Set(edges.map((e) => e.target));
  const rootNode = nodes.find((n) => !targets.has(n.id));
  if (!rootNode) return needInput("Load a tree first (e.g. the Binary Tree example)");

  const childOf = (id: string, side: string) => {
    const e = edges.find((x) => x.source === id && x.sourceHandle === side);
    return e ? e.target : null;
  };
  const build = (id: string): TNode => {
    const n = byId.get(id)!;
    const v = n.data.values.value;
    const lbl = n.data.values.label;
    const l = childOf(id, "left");
    const r = childOf(id, "right");
    return {
      id,
      val: typeof v === "number" ? v : Number(v),
      label: typeof lbl === "string" && lbl ? lbl : undefined,
      left: l ? build(l) : null,
      right: r ? build(r) : null,
    };
  };
  let root = build(rootNode.id);

  const steps: AlgoStep[] = [];
  const snap = (hi: string[], note: string) => {
    const g = treeGraph([root]);
    const states: Record<string, NodeVizState> = {};
    for (const id of hi) states[id] = "current";
    steps.push({ ...empty, states, note, graph: g });
  };

  snap([], "Original tree");
  if (!root.left) {
    snap([root.id], `Root ${root.val} has no left child — nothing to rotate right`);
    return steps;
  }
  const pivot = root.left;
  snap([root.id, pivot.id], `Right-rotate at ${root.val}: the pivot is its left child ${pivot.val}`);
  const T2 = pivot.right; // pivot's right subtree moves under the old root
  pivot.right = root;
  root.left = T2;
  root = pivot;
  snap(
    [root.id, root.right!.id],
    `${root.val} becomes the root; ${root.right!.val} moves down and adopts ${pivot.val}'s old right subtree`,
  );
  snap([], "After the right rotation (still a valid BST)");
  return steps;
}

/** Build the Huffman tree bottom-up, drawing each merge; final edges are labelled 0/1. */
export function huffmanTree(nodes: RFNode[]): AlgoStep[] {
  const { ids, vals } = arrayFrom(nodes);
  const label = new Map(nodes.map((nd) => [nd.id, labelOf(nd)]));
  const empty = emptyStep();
  if (ids.length < 2) return needInput("Need at least two numeric nodes (symbol frequencies)");

  interface HNode extends TNode {
    weight: number;
    left: HNode | null;
    right: HNode | null;
  }
  let counter = 0;
  let forest: HNode[] = ids.map((id, i) => ({
    id: `h${counter++}`,
    val: vals[i],
    label: label.get(id)!,
    weight: vals[i],
    left: null,
    right: null,
  }));
  const steps: AlgoStep[] = [];
  const view = () => forest.slice().sort((a, b) => a.weight - b.weight).map((t) => `${t.label ?? t.weight}:${t.weight}`);
  const snap = (hi: string[], note: string) => {
    const g = treeGraph(forest);
    const states: Record<string, NodeVizState> = {};
    for (const id of hi) states[id] = "current";
    steps.push({ ...empty, states, note, graph: g, frontier: view(), frontierLabel: "forest" });
  };

  snap([], "Each symbol starts as a leaf; repeatedly merge the two lightest trees");
  while (forest.length > 1) {
    forest.sort((a, b) => a.weight - b.weight);
    const a = forest.shift()!;
    const b = forest.shift()!;
    const parent: HNode = { id: `h${counter++}`, val: a.weight + b.weight, weight: a.weight + b.weight, left: a, right: b };
    forest.push(parent);
    snap([parent.id, a.id, b.id], `Merge ${a.label ?? a.weight}(${a.weight}) + ${b.label ?? b.weight}(${b.weight}) → ${parent.weight}`);
  }

  // Final frame: label edges 0/1 and badge each leaf with its code.
  const rootTree = forest[0];
  const code = new Map<string, string>();
  const assign = (n: HNode | null, pre: string) => {
    if (!n) return;
    if (!n.left && !n.right) {
      code.set(n.id, pre || "0");
      return;
    }
    assign(n.left, pre + "0");
    assign(n.right, pre + "1");
  };
  assign(rootTree, "");
  const codeList: string[] = [];
  const collect = (n: HNode | null) => {
    if (!n) return;
    if (!n.left && !n.right) {
      codeList.push(`${n.label}=${code.get(n.id)}`);
      return;
    }
    collect(n.left);
    collect(n.right);
  };
  collect(rootTree);
  const g = treeGraph([rootTree], true);
  const states: Record<string, NodeVizState> = {};
  const badges: Record<string, string> = {};
  for (const gn of g.nodes) {
    states[gn.id] = "visited";
    if (code.has(gn.id)) badges[gn.id] = code.get(gn.id)!;
  }
  steps.push({ ...empty, states, badges, note: `Huffman tree complete — codes: ${codeList.join(", ")}`, graph: g });
  return steps;
}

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

/**
 * Cheap prerequisite check for the Animate menu: `false` greys the entry out.
 * Mirrors each algorithm's input guard (plus "would be meaningful" checks like
 * needing edges for graph algorithms). The caller keeps everything enabled on an
 * empty canvas, where picking an entry auto-loads its matching example instead.
 */
export function isSuited(algoId: string, nodes: RFNode[], edges: Edge[]): boolean {
  const numeric = nodes.filter((n) => typeof n.data.values.value === "number").length;
  const graph = nodes.length >= 2 && edges.length >= 1;
  const treeRoot = edges.length >= 1 && nodes.some((n) => !edges.some((e) => e.target === n.id));
  const leftRight = edges.some((e) => e.sourceHandle === "left" || e.sourceHandle === "right");
  switch (algoId) {
    case "bfs":
    case "dfs":
    case "scc":
    case "topo":
    case "dijkstra":
    case "bellmanford":
    case "astar":
    case "kruskal":
    case "prim":
    case "unionfind":
    case "vertexcover":
    case "maxcut":
    case "karger":
    case "floyd":
      return graph;
    case "preorder":
    case "inorder":
    case "postorder":
      return treeRoot;
    case "bstsearch":
    case "rotate":
      return treeRoot && leftRight;
    case "bubble":
    case "selection":
    case "insertion":
    case "merge":
    case "quick":
    case "heap":
    case "inversions":
    case "huffman":
    case "huffmantree":
      return numeric >= 2;
    case "quickselect":
    case "wis":
    case "optbst":
    case "hashtable":
    case "bloom":
    case "bstinsert":
      return numeric >= 1;
    case "knapsack":
      return (
        nodes.some((n) => typeof n.data.values.weight === "number" && typeof n.data.values.value === "number") &&
        nodes.some((n) => typeof n.data.values.capacity === "number" && (n.data.values.capacity as number) >= 1)
      );
    case "alignment":
      return nodes.filter((n) => typeof n.data.values.seq === "string" && (n.data.values.seq as string).length > 0).length >= 2;
    case "interval":
      return nodes.some((n) => typeof n.data.values.start === "number" && typeof n.data.values.finish === "number");
    default:
      return true;
  }
}

export const ALGORITHMS: AlgoDef[] = [
  { id: "bfs", label: "BFS (breadth-first)", group: "Graph traversal", complexity: "O(V + E)", example: "Weighted Graph", run: bfs },
  { id: "dfs", label: "DFS (depth-first)", group: "Graph traversal", complexity: "O(V + E)", example: "Weighted Graph", run: dfs },
  { id: "scc", label: "Strongly connected components (Kosaraju)", group: "Graph traversal", complexity: "O(V + E)", example: "Directed Graph (SCC)", run: (n, e) => scc(n, e) },
  { id: "topo", label: "Topological sort", group: "Graph traversal", complexity: "O(V + E)", example: "Course Prerequisites (DAG)", run: (n, e) => topoSort(n, e) },
  { id: "preorder", label: "Tree preorder", group: "Trees", complexity: "O(n)", example: "Binary Tree", run: (n, e, s) => treeTraversal(n, e, s, "pre") },
  { id: "inorder", label: "Tree inorder", group: "Trees", complexity: "O(n)", example: "Binary Tree", run: (n, e, s) => treeTraversal(n, e, s, "in") },
  { id: "postorder", label: "Tree postorder", group: "Trees", complexity: "O(n)", example: "Binary Tree", run: (n, e, s) => treeTraversal(n, e, s, "post") },
  { id: "bstsearch", label: "BST search (pick the target node)", group: "Trees", complexity: "O(h)", example: "Binary Tree", run: bstSearch },
  { id: "bubble", label: "Bubble sort", group: "Sorting & order stats", complexity: "O(n²)", example: "Array (unsorted)", run: (n) => bubbleSort(n) },
  { id: "selection", label: "Selection sort", group: "Sorting & order stats", complexity: "O(n²)", example: "Array (unsorted)", run: (n) => selectionSort(n) },
  { id: "insertion", label: "Insertion sort", group: "Sorting & order stats", complexity: "O(n²)", example: "Array (unsorted)", run: (n) => insertionSort(n) },
  { id: "merge", label: "Merge sort", group: "Sorting & order stats", complexity: "O(n log n)", example: "Array (unsorted)", run: (n) => mergeSort(n) },
  { id: "quick", label: "Quicksort", group: "Sorting & order stats", complexity: "O(n log n) avg", example: "Array (unsorted)", run: (n) => quickSort(n) },
  { id: "heap", label: "Heapsort", group: "Sorting & order stats", complexity: "O(n log n)", example: "Array (unsorted)", run: (n) => heapSort(n) },
  { id: "quickselect", label: "Quickselect (i-th order statistic)", group: "Sorting & order stats", complexity: "O(n) avg", example: "Array (unsorted)", run: (n, _e, s) => quickSelect(n, s) },
  { id: "inversions", label: "Counting inversions", group: "Sorting & order stats", complexity: "O(n log n)", example: "Array (unsorted)", run: (n) => countingInversions(n) },
  { id: "dijkstra", label: "Dijkstra (edge labels = weights)", group: "Shortest path", complexity: "O(V²) (no heap)", example: "Weighted Graph", run: dijkstra },
  { id: "bellmanford", label: "Bellman-Ford (allows negative weights)", group: "Shortest path", complexity: "O(V·E)", example: "Negative-weight Graph (Bellman-Ford)", run: bellmanFord },
  {
    id: "astar",
    label: "A* — pick a goal node",
    group: "Shortest path",
    complexity: "O(V²) (no heap)",
    example: "Weighted Graph",
    needsGoal: true,
    run: (n, e, s, goalId) => (goalId ? aStar(n, e, s, goalId) : []),
  },
  { id: "kruskal", label: "MST — Kruskal", group: "Minimum spanning tree", complexity: "O(E log E)", example: "Weighted Graph", run: (n, e) => kruskal(n, e) },
  { id: "prim", label: "MST — Prim", group: "Minimum spanning tree", complexity: "O(V·E) (no heap)", example: "Weighted Graph", run: prim },
  { id: "wis", label: "Weighted independent set", group: "Dynamic programming", complexity: "O(n)", example: "Array (unsorted)", run: (n) => weightedIndependentSet(n) },
  { id: "knapsack", label: "0/1 Knapsack", group: "Dynamic programming", complexity: "O(n·W)", example: "Knapsack (items + capacity)", run: (n) => knapsack(n) },
  { id: "alignment", label: "Sequence alignment (Needleman–Wunsch)", group: "Dynamic programming", complexity: "O(m·n)", example: "Sequence Alignment", run: (n) => sequenceAlignment(n) },
  { id: "optbst", label: "Optimal binary search tree", group: "Dynamic programming", complexity: "O(n³)", example: "Array (unsorted)", run: (n) => optimalBST(n) },
  { id: "floyd", label: "Floyd–Warshall (all-pairs shortest paths)", group: "Dynamic programming", complexity: "O(V³)", example: "Weighted Graph", run: (n, e) => floydWarshall(n, e) },
  { id: "interval", label: "Interval scheduling (earliest finish)", group: "Greedy", complexity: "O(n log n)", example: "Intervals (scheduling)", run: (n) => intervalScheduling(n) },
  { id: "huffman", label: "Huffman coding", group: "Greedy", complexity: "O(n log n)", example: "Huffman (symbol frequencies)", run: (n) => huffman(n) },
  { id: "unionfind", label: "Union–Find (rank + path compression)", group: "Greedy", complexity: "O(α(n)) per op", example: "Weighted Graph", run: (n, e) => unionFind(n, e) },
  { id: "vertexcover", label: "Vertex cover (2-approximation)", group: "Randomized & NP-hard", complexity: "O(E)", example: "Weighted Graph", run: (n, e) => vertexCover(n, e) },
  { id: "maxcut", label: "Max cut (local search)", group: "Randomized & NP-hard", complexity: "O(V·E) per pass", example: "Weighted Graph", run: (n, e) => maxCutLocalSearch(n, e) },
  { id: "karger", label: "Karger min-cut (randomized)", group: "Randomized & NP-hard", complexity: "O(E) per run", example: "Weighted Graph", run: (n, e) => kargerMinCut(n, e) },
  { id: "hashtable", label: "Hash table (linear probing)", group: "Hashing", complexity: "O(1) avg per insert", example: "Array (unsorted)", run: (n) => hashTableProbing(n) },
  { id: "bloom", label: "Bloom filter", group: "Hashing", complexity: "O(k) per op", example: "Array (unsorted)", run: (n) => bloomFilter(n) },
  { id: "bstinsert", label: "BST insert (build a tree)", group: "Structural (tree ops)", complexity: "O(h) per insert", example: "Array (unsorted)", run: (n) => bstInsert(n) },
  { id: "rotate", label: "Tree rotation (right at root)", group: "Structural (tree ops)", complexity: "O(1)", example: "Binary Tree", run: (n, e) => treeRotation(n, e) },
  { id: "huffmantree", label: "Huffman tree (build & label)", group: "Structural (tree ops)", complexity: "O(n log n)", example: "Huffman (symbol frequencies)", run: (n) => huffmanTree(n) },
];
