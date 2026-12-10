import type { Edge } from "@xyflow/react";
import type { AlgoStep, EdgeVizState, NodeVizState, RFNode } from "./types";
import { arrayFrom, emptyStep, labelOf, needInput } from "./helpers";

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
    root: string;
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
