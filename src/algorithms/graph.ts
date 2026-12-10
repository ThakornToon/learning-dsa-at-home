import type { Edge } from "@xyflow/react";
import type { AlgoStep, EdgeVizState, NodeVizState, RFNode } from "./types";
import { buildAdjacency, edgeBetween, emptyStep, labelOf, needInput } from "./helpers";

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

/** Strongly connected components (Kosaraju, two DFS passes). */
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

  const order: string[] = [];
  const seen = new Set<string>();
  const dfs1 = (u: string) => {
    seen.add(u);
    for (const v of adj.get(u) ?? []) if (!seen.has(v)) dfs1(v);
    order.push(u);
  };
  steps.push(snap(null, "Pass 1: DFS on the graph, recording finish order"));
  for (const n of nodes) if (!seen.has(n.id)) dfs1(n.id);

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

/** Topological sort (DFS finish order on a directed graph). */
export function topoSort(nodes: RFNode[], edges: Edge[]): AlgoStep[] {
  const label = new Map(nodes.map((n) => [n.id, labelOf(n)]));
  const adj = new Map<string, { to: string; edgeId: string }[]>();
  for (const e of edges) {
    if (!adj.has(e.source)) adj.set(e.source, []);
    adj.get(e.source)!.push({ to: e.target, edgeId: e.id });
  }
  const state = new Map<string, "unvisited" | "active" | "done">(nodes.map((n) => [n.id, "unvisited"]));
  const order: string[] = [];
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

  steps.push(snap(null, "Topological sort (DFS) — each node is placed before everything it points to"));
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

/** Kahn's algorithm for topological sort (BFS with in-degree tracking). */
export function kahnTopoSort(nodes: RFNode[], edges: Edge[]): AlgoStep[] {
  if (nodes.length < 1) return needInput("Add vertices and directed edges first");
  const label = new Map(nodes.map((n) => [n.id, labelOf(n)]));
  const adj = new Map<string, { to: string; edgeId: string }[]>();
  const indeg = new Map<string, number>(nodes.map((n) => [n.id, 0]));
  for (const e of edges) {
    if (!adj.has(e.source)) adj.set(e.source, []);
    adj.get(e.source)!.push({ to: e.target, edgeId: e.id });
    indeg.set(e.target, (indeg.get(e.target) ?? 0) + 1);
  }

  const queue: string[] = [];
  for (const n of nodes) if ((indeg.get(n.id) ?? 0) === 0) queue.push(n.id);
  const done = new Set<string>();
  const order: string[] = [];
  const steps: AlgoStep[] = [];

  const snap = (current: string | null, note: string, activeEdgeId: string | null = null): AlgoStep => {
    const states: Record<string, NodeVizState> = {};
    const badges: Record<string, string> = {};
    for (const n of nodes) {
      badges[n.id] = `in:${indeg.get(n.id) ?? 0}`;
      if (done.has(n.id)) states[n.id] = "visited";
      else if (queue.includes(n.id)) states[n.id] = "frontier";
      else states[n.id] = "unvisited";
    }
    if (current) states[current] = "current";
    return { states, badges, note, activeEdgeId, frontier: queue.map((id) => label.get(id)!), frontierLabel: "Queue (in=0)" };
  };

  steps.push(snap(null, `Kahn's topological sort: enqueue vertices with in-degree 0 (${queue.map((id) => label.get(id)).join(", ") || "none"})`));
  while (queue.length > 0) {
    const u = queue.shift()!;
    done.add(u);
    order.push(u);
    steps.push(snap(u, `Pop ${label.get(u)} → append to order [${order.map((id) => label.get(id)).join(", ")}]`));
    for (const { to, edgeId } of adj.get(u) ?? []) {
      const nextDeg = (indeg.get(to) ?? 0) - 1;
      indeg.set(to, nextDeg);
      if (nextDeg === 0) {
        queue.push(to);
        steps.push(snap(u, `Decrement ${label.get(to)} in-degree to 0 — enqueue`, edgeId));
      } else {
        steps.push(snap(u, `Decrement ${label.get(to)} in-degree → ${nextDeg}`, edgeId));
      }
    }
  }

  if (order.length < nodes.length) {
    steps.push(snap(null, `Cycle detected! Only ${order.length}/${nodes.length} vertices processed — no valid topological order`));
  } else {
    steps.push(snap(null, `Topological order: ${order.map((id) => label.get(id)).join(" → ")}`));
  }
  return steps;
}

/** Bipartite check via BFS 2-coloring (A vs B); flags odd cycles if not bipartite. */
export function bipartiteCheck(nodes: RFNode[], edges: Edge[], startId: string): AlgoStep[] {
  if (nodes.length < 2) return needInput("Need a graph with at least 2 vertices");
  const adj = new Map<string, { to: string; edgeId: string }[]>();
  const add = (a: string, b: string, edgeId: string) => {
    if (!adj.has(a)) adj.set(a, []);
    adj.get(a)!.push({ to: b, edgeId });
  };
  for (const e of edges) {
    add(e.source, e.target, e.id);
    add(e.target, e.source, e.id); // 2-coloring treats underlying graph as undirected
  }

  const label = new Map(nodes.map((n) => [n.id, labelOf(n)]));
  const color = new Map<string, 0 | 1>();
  const steps: AlgoStep[] = [];
  let conflictEdge: string | null = null;

  const snap = (current: string | null, note: string, activeEdgeId: string | null = null): AlgoStep => {
    const states: Record<string, NodeVizState> = {};
    const badges: Record<string, string> = {};
    for (const n of nodes) {
      const c = color.get(n.id);
      if (c === 0) {
        states[n.id] = "frontier";
        badges[n.id] = "A";
      } else if (c === 1) {
        states[n.id] = "visited";
        badges[n.id] = "B";
      } else {
        states[n.id] = "unvisited";
      }
    }
    if (current) states[current] = "current";
    const edgeStates: Record<string, EdgeVizState> = {};
    if (conflictEdge) edgeStates[conflictEdge] = "rejected";
    return { ...emptyStep(), states, badges, edgeStates, note, activeEdgeId };
  };

  steps.push(snap(null, "Check if the graph is bipartite (2-colorable with A and B)"));
  const roots = [startId, ...nodes.map((n) => n.id).filter((id) => id !== startId)];

  for (const root of roots) {
    if (color.has(root)) continue;
    color.set(root, 0);
    const queue = [root];
    steps.push(snap(root, `Color ${label.get(root)} as A`));
    while (queue.length > 0) {
      const u = queue.shift()!;
      const cu = color.get(u)!;
      const nextColor: 0 | 1 = cu === 0 ? 1 : 0;
      const nextName = nextColor === 0 ? "A" : "B";
      for (const { to, edgeId } of adj.get(u) ?? []) {
        if (!color.has(to)) {
          color.set(to, nextColor);
          queue.push(to);
          steps.push(snap(u, `${label.get(u)} is ${cu === 0 ? "A" : "B"} → color neighbour ${label.get(to)} as ${nextName}`, edgeId));
        } else if (color.get(to) === cu) {
          conflictEdge = edgeId;
          steps.push(snap(to, `Conflict on ${label.get(u)}–${label.get(to)}: both are ${cu === 0 ? "A" : "B"}! Odd cycle found → NOT bipartite`, edgeId));
          return steps;
        }
      }
    }
  }

  steps.push(snap(null, "Graph is bipartite! Every edge connects set A to set B"));
  return steps;
}

/** Tarjan's algorithm to find all bridges (critical edges whose removal disconnects a component). */
export function tarjanBridges(nodes: RFNode[], edges: Edge[], startId: string): AlgoStep[] {
  if (nodes.length < 2 || edges.length < 1) return needInput("Need a graph with vertices and edges");
  const adj = new Map<string, { to: string; edgeId: string }[]>();
  const add = (a: string, b: string, edgeId: string) => {
    if (!adj.has(a)) adj.set(a, []);
    adj.get(a)!.push({ to: b, edgeId });
  };
  for (const e of edges) {
    add(e.source, e.target, e.id);
    add(e.target, e.source, e.id);
  }

  const label = new Map(nodes.map((n) => [n.id, labelOf(n)]));
  const disc = new Map<string, number>();
  const low = new Map<string, number>();
  const bridges = new Set<string>();
  const treeEdges = new Set<string>();
  let timer = 0;
  const steps: AlgoStep[] = [];

  const snap = (current: string | null, note: string, candidateEdge: string | null = null): AlgoStep => {
    const states: Record<string, NodeVizState> = {};
    const badges: Record<string, string> = {};
    for (const n of nodes) {
      states[n.id] = disc.has(n.id) ? "visited" : "unvisited";
      if (disc.has(n.id)) badges[n.id] = `${disc.get(n.id)}/${low.get(n.id)}`;
    }
    if (current) states[current] = "current";
    const edgeStates: Record<string, EdgeVizState> = {};
    for (const id of treeEdges) edgeStates[id] = "rejected";
    for (const id of bridges) edgeStates[id] = "tree";
    if (candidateEdge && !bridges.has(candidateEdge)) edgeStates[candidateEdge] = "candidate";
    return {
      ...emptyStep(),
      states,
      badges,
      edgeStates,
      note,
      frontier: [...bridges].map((id) => {
        const e = edges.find((x) => x.id === id)!;
        return `${label.get(e.source)}–${label.get(e.target)}`;
      }),
      frontierLabel: "Bridges",
    };
  };

  steps.push(snap(null, "Tarjan's bridges: badges show disc/low timestamps; bridges highlight green"));
  const dfsVisit = (u: string, parentEdge: string | null) => {
    timer++;
    disc.set(u, timer);
    low.set(u, timer);
    steps.push(snap(u, `Visit ${label.get(u)}: disc = low = ${timer}`));
    for (const { to, edgeId } of adj.get(u) ?? []) {
      if (edgeId === parentEdge) continue;
      if (!disc.has(to)) {
        treeEdges.add(edgeId);
        dfsVisit(to, edgeId);
        low.set(u, Math.min(low.get(u)!, low.get(to)!));
        if (low.get(to)! > disc.get(u)!) {
          bridges.add(edgeId);
          steps.push(snap(u, `low[${label.get(to)}]=${low.get(to)} > disc[${label.get(u)}]=${disc.get(u)} → ${label.get(u)}–${label.get(to)} is a BRIDGE!`, edgeId));
        } else {
          steps.push(snap(u, `Backtrack from ${label.get(to)} to ${label.get(u)}: update low[${label.get(u)}] = ${low.get(u)}`, edgeId));
        }
      } else {
        low.set(u, Math.min(low.get(u)!, disc.get(to)!));
        steps.push(snap(u, `Back-edge ${label.get(u)}–${label.get(to)}: low[${label.get(u)}] = ${low.get(u)}`, edgeId));
      }
    }
  };

  const order = [startId, ...nodes.map((n) => n.id).filter((id) => id !== startId)];
  for (const id of order) if (!disc.has(id)) dfsVisit(id, null);

  steps.push(snap(null, `Done — found ${bridges.size} bridge${bridges.size === 1 ? "" : "s"}`));
  return steps;
}
