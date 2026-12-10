import type { Edge } from "@xyflow/react";
import type { AlgoStep, EdgeVizState, NodeVizState, RFNode } from "./types";
import { labelOf, weightOf } from "./helpers";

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
    if (u === null) break;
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

export function bellmanFord(nodes: RFNode[], edges: Edge[], startId: string): AlgoStep[] {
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

  for (const { from, to, w, edgeId } of dir) {
    if (dist.get(from)! !== Infinity && dist.get(from)! + w < dist.get(to)!) {
      steps.push(snap(to, `Negative cycle detected on ${label.get(from)}→${label.get(to)} — no shortest paths`, edgeId));
      return steps;
    }
  }

  steps.push(snap(null, "Bellman-Ford complete — badges show shortest distances"));
  return steps;
}
