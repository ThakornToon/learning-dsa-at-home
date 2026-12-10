import type { Edge } from "@xyflow/react";
import type { AlgoStep, EdgeVizState, NodeVizState, RFNode } from "./types";
import { emptyStep, labelOf, needInput, undirectedEdges } from "./helpers";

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
    if (cover.has(e.a) || cover.has(e.b)) continue;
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
  const side = new Map(nodes.map((n, i) => [n.id, i % 2 === 1]));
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
      if (find(e.a) === find(e.b)) edgeStates[e.id] = "rejected";
      else if (supers <= 2) edgeStates[e.id] = "tree";
    }
    if (candidate) edgeStates[candidate] = "candidate";
    return { ...empty, states, badges, edgeStates, note };
  };

  steps.push(snap([], "Karger's algorithm: contract a random edge until two super-nodes remain"));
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
