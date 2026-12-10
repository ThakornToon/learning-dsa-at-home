import type { Edge } from "@xyflow/react";
import type { AlgoStep, DpCell, DpCellState, DpTable, NodeVizState, RFNode } from "./types";
import { arrayFrom, emptyStep, labelOf, needInput, weightOf } from "./helpers";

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

/** Longest Increasing Subsequence (LIS) on a row of numeric nodes. */
export function longestIncreasingSubsequence(nodes: RFNode[]): AlgoStep[] {
  const { ids, vals } = arrayFrom(nodes);
  const n = ids.length;
  const empty = emptyStep();
  if (n < 1) return needInput("Need at least one numeric node");

  const dp = new Array<number>(n).fill(1);
  const prev = new Array<number>(n).fill(-1);
  const colHeaders = vals.map((v, i) => `[${i}]:${v}`);
  const steps: AlgoStep[] = [];

  const mkTable = (filled: number, active?: number, deps: number[] = [], path?: Set<number>): DpTable => ({
    caption: "Longest Increasing Subsequence — dp[i] = 1 + max { dp[j] : j < i and a[j] < a[i] }",
    cornerLabel: "idx",
    colHeaders,
    rowHeaders: ["dp", "prev"],
    rows: [
      dp.map((v, i) => ({
        text: i <= filled ? String(v) : "",
        state: path?.has(i) ? "path" : i === active ? "active" : deps.includes(i) ? "dep" : undefined,
      })),
      prev.map((p, i) => ({
        text: i <= filled ? (p === -1 ? "·" : String(p)) : "",
        state: path?.has(i) ? "path" : i === active ? "active" : undefined,
      })),
    ],
  });

  const nodeStates = (cur?: number, dep?: number, path?: Set<number>): Record<string, NodeVizState> => {
    const st: Record<string, NodeVizState> = {};
    ids.forEach((id, i) => {
      if (path?.has(i)) st[id] = "visited";
      else if (i === cur) st[id] = "current";
      else if (i === dep) st[id] = "frontier";
      else st[id] = "unvisited";
    });
    return st;
  };

  steps.push({ ...empty, states: nodeStates(0), note: "Initialize every dp[i] = 1 (each element alone is an IS of length 1)", table: mkTable(0, 0) });

  for (let i = 1; i < n; i++) {
    steps.push({ ...empty, states: nodeStates(i), note: `Compute dp[${i}] for value ${vals[i]}`, table: mkTable(i, i) });
    for (let j = 0; j < i; j++) {
      if (vals[j] < vals[i] && dp[j] + 1 > dp[i]) {
        dp[i] = dp[j] + 1;
        prev[i] = j;
        steps.push({
          ...empty,
          states: nodeStates(i, j),
          note: `${vals[j]} < ${vals[i]} and dp[${j}]+1 = ${dp[i]} > best → update dp[${i}] = ${dp[i]}`,
          table: mkTable(i, i, [j]),
        });
      }
    }
  }

  let bestIdx = 0;
  for (let i = 1; i < n; i++) if (dp[i] > dp[bestIdx]) bestIdx = i;
  const lisIndices = new Set<number>();
  const lisVals: number[] = [];
  for (let cur = bestIdx; cur !== -1; cur = prev[cur]) {
    lisIndices.add(cur);
    lisVals.unshift(vals[cur]);
  }
  steps.push({
    ...empty,
    states: nodeStates(undefined, undefined, lisIndices),
    note: `LIS length = ${dp[bestIdx]} → [${lisVals.join(", ")}]`,
    table: mkTable(n - 1, undefined, [], lisIndices),
    frontier: lisVals.map(String),
    frontierLabel: "LIS",
  });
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

/** Coin Change (minimum coins to make target `amount` from `coin` denominations). */
export function coinChange(nodes: RFNode[]): AlgoStep[] {
  const empty = emptyStep();
  const coinsNodes = nodes
    .filter((n) => typeof n.data.values.coin === "number" && (n.data.values.coin as number) > 0)
    .sort((a, b) => (a.data.values.coin as number) - (b.data.values.coin as number));
  const amtNode = nodes.find((n) => typeof n.data.values.amount === "number" && (n.data.values.amount as number) >= 1);
  if (coinsNodes.length < 1 || !amtNode) {
    return needInput("Need coin nodes (`coin`) and a target (`amount`) — try 'Coin Change (coins + amount)'");
  }

  const coins = coinsNodes.map((c) => c.data.values.coin as number);
  const target = Math.min(25, Math.floor(amtNode.data.values.amount as number));
  const INF = Infinity;
  const dp = new Array<number>(target + 1).fill(INF);
  const choice = new Array<number>(target + 1).fill(-1);
  dp[0] = 0;

  const colHeaders = Array.from({ length: target + 1 }, (_, a) => String(a));
  const fmt = (x: number) => (x === INF ? "∞" : String(x));
  const steps: AlgoStep[] = [];

  const mkTable = (active?: number, deps: number[] = [], path?: Set<number>): DpTable => ({
    caption: `Coin change (coins: [${coins.join(", ")}], target ${target}) — dp[a] = min ( 1 + dp[a − c] )`,
    cornerLabel: "amt",
    colHeaders,
    rowHeaders: ["min coins", "last coin"],
    rows: [
      dp.map((v, a) => ({
        text: fmt(v),
        state: path?.has(a) ? "path" : a === active ? "active" : deps.includes(a) ? "dep" : undefined,
      })),
      choice.map((c, a) => ({
        text: c === -1 ? "·" : String(c),
        state: path?.has(a) ? "path" : a === active ? "active" : undefined,
      })),
    ],
  });

  const nodeStates = (activeCoin?: number, usedCoins?: Set<number>): Record<string, NodeVizState> => {
    const st: Record<string, NodeVizState> = {};
    coinsNodes.forEach((n) => {
      const c = n.data.values.coin as number;
      if (c === activeCoin) st[n.id] = "current";
      else if (usedCoins?.has(c)) st[n.id] = "visited";
      else st[n.id] = "unvisited";
    });
    st[amtNode.id] = "frontier";
    return st;
  };

  steps.push({ ...empty, states: nodeStates(), note: "Base case: dp[0] = 0 coins, others ∞", table: mkTable(0) });

  for (let a = 1; a <= target; a++) {
    const deps: number[] = [];
    for (const c of coins) {
      if (a - c >= 0 && dp[a - c] !== INF) {
        deps.push(a - c);
        if (dp[a - c] + 1 < dp[a]) {
          dp[a] = dp[a - c] + 1;
          choice[a] = c;
          steps.push({
            ...empty,
            states: nodeStates(c),
            note: `Amount ${a}: use coin ${c} + dp[${a - c}](${dp[a - c]}) = ${dp[a]} coins`,
            table: mkTable(a, [a - c]),
          });
        }
      }
    }
    if (choice[a] === -1) {
      steps.push({ ...empty, states: nodeStates(), note: `Amount ${a} unreachable with given coins`, table: mkTable(a, deps) });
    }
  }

  if (dp[target] === INF) {
    steps.push({ ...empty, states: nodeStates(), note: `Cannot make amount ${target}`, table: mkTable() });
  } else {
    const usedPath = new Set<number>([0]);
    const usedCoins: number[] = [];
    let cur = target;
    while (cur > 0 && choice[cur] !== -1) {
      usedPath.add(cur);
      usedCoins.push(choice[cur]);
      cur -= choice[cur];
    }
    steps.push({
      ...empty,
      states: nodeStates(undefined, new Set(usedCoins)),
      note: `Minimum coins for ${target} = ${dp[target]} → [${usedCoins.join(" + ")}]`,
      table: mkTable(undefined, [], usedPath),
      frontier: usedCoins.map(String),
      frontierLabel: "Coins",
    });
  }
  return steps;
}

/** Needleman–Wunsch global sequence alignment on two nodes carrying a `seq` string. */
export function sequenceAlignment(nodes: RFNode[]): AlgoStep[] {
  const empty = emptyStep();
  const seqNodes = nodes
    .filter((n) => typeof n.data.values.seq === "string" && (n.data.values.seq as string).length > 0)
    .sort((a, b) => a.position.y - b.position.y || a.position.x - b.position.x);
  if (seqNodes.length < 2) return needInput("Need two nodes each carrying a non-empty `seq` string");

  const GAP = 2;
  const MIS = 1;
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

/** Longest Common Subsequence (LCS) on two `seq` nodes. */
export function longestCommonSubsequence(nodes: RFNode[]): AlgoStep[] {
  const empty = emptyStep();
  const seqNodes = nodes
    .filter((n) => typeof n.data.values.seq === "string" && (n.data.values.seq as string).length > 0)
    .sort((a, b) => a.position.y - b.position.y || a.position.x - b.position.x);
  if (seqNodes.length < 2) return needInput("Need two nodes each carrying a non-empty `seq` string");

  const s1 = (seqNodes[0].data.values.seq as string).toUpperCase();
  const s2 = (seqNodes[1].data.values.seq as string).toUpperCase();
  const m = s1.length;
  const k = s2.length;
  const L = Array.from({ length: m + 1 }, () => new Array<number>(k + 1).fill(0));
  const colHeaders = ["∅", ...s2.split("")];
  const rowHeaders = ["∅", ...s1.split("")];
  const steps: AlgoStep[] = [];

  const mkTable = (filled: number, active?: [number, number], deps: [number, number][] = [], pathCells?: [number, number][]): DpTable => ({
    caption: `Longest Common Subsequence — ${s1} vs ${s2}`,
    cornerLabel: "",
    colHeaders,
    rowHeaders,
    rows: L.map((r, i) =>
      r.map((val, j) => {
        let state: DpCellState | undefined;
        if (active && active[0] === i && active[1] === j) state = "active";
        else if (deps.some((d) => d[0] === i && d[1] === j)) state = "dep";
        else if (pathCells?.some((p) => p[0] === i && p[1] === j)) state = "path";
        const ok = i === 0 || j === 0 || i * (k + 1) + j <= filled;
        return { text: ok ? String(val) : "", state };
      }),
    ),
  });

  steps.push({ ...empty, states: {}, note: "Base row & column are 0 (LCS with empty string is 0)", table: mkTable(0) });

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= k; j++) {
      if (s1[i - 1] === s2[j - 1]) {
        L[i][j] = L[i - 1][j - 1] + 1;
        steps.push({
          ...empty,
          states: {},
          note: `'${s1[i - 1]}' == '${s2[j - 1]}' → 1 + L[${i - 1}][${j - 1}] = ${L[i][j]}`,
          table: mkTable(i * (k + 1) + j, [i, j], [[i - 1, j - 1]]),
        });
      } else {
        L[i][j] = Math.max(L[i - 1][j], L[i][j - 1]);
        steps.push({
          ...empty,
          states: {},
          note: `'${s1[i - 1]}' != '${s2[j - 1]}' → max( ↑${L[i - 1][j]}, ←${L[i][j - 1]} ) = ${L[i][j]}`,
          table: mkTable(i * (k + 1) + j, [i, j], [[i - 1, j], [i, j - 1]]),
        });
      }
    }
  }

  const pathCells: [number, number][] = [];
  let lcs = "";
  let i = m;
  let j = k;
  while (i > 0 && j > 0) {
    pathCells.push([i, j]);
    if (s1[i - 1] === s2[j - 1]) {
      lcs = s1[i - 1] + lcs;
      i--;
      j--;
    } else if (L[i - 1][j] >= L[i][j - 1]) {
      i--;
    } else {
      j--;
    }
  }
  pathCells.push([i, j]);
  steps.push({
    ...empty,
    states: {},
    note: `LCS length = ${L[m][k]} → "${lcs}"`,
    table: mkTable((m + 1) * (k + 1), undefined, [], pathCells),
    frontier: lcs ? [lcs] : [],
    frontierLabel: "LCS",
  });
  return steps;
}

/** Levenshtein Edit Distance (insert, delete, replace cost = 1) on two `seq` nodes. */
export function editDistance(nodes: RFNode[]): AlgoStep[] {
  const empty = emptyStep();
  const seqNodes = nodes
    .filter((n) => typeof n.data.values.seq === "string" && (n.data.values.seq as string).length > 0)
    .sort((a, b) => a.position.y - b.position.y || a.position.x - b.position.x);
  if (seqNodes.length < 2) return needInput("Need two nodes each carrying a non-empty `seq` string");

  const s1 = (seqNodes[0].data.values.seq as string).toUpperCase();
  const s2 = (seqNodes[1].data.values.seq as string).toUpperCase();
  const m = s1.length;
  const k = s2.length;
  const D = Array.from({ length: m + 1 }, () => new Array<number>(k + 1).fill(0));
  for (let i = 0; i <= m; i++) D[i][0] = i;
  for (let j = 0; j <= k; j++) D[0][j] = j;

  const colHeaders = ["∅", ...s2.split("")];
  const rowHeaders = ["∅", ...s1.split("")];
  const steps: AlgoStep[] = [];

  const mkTable = (filled: number, active?: [number, number], deps: [number, number][] = [], pathCells?: [number, number][]): DpTable => ({
    caption: `Levenshtein Edit Distance — transform "${s1}" → "${s2}"`,
    cornerLabel: "",
    colHeaders,
    rowHeaders,
    rows: D.map((r, i) =>
      r.map((val, j) => {
        let state: DpCellState | undefined;
        if (active && active[0] === i && active[1] === j) state = "active";
        else if (deps.some((d) => d[0] === i && d[1] === j)) state = "dep";
        else if (pathCells?.some((p) => p[0] === i && p[1] === j)) state = "path";
        const ok = i === 0 || j === 0 || i * (k + 1) + j <= filled;
        return { text: ok ? String(val) : "", state };
      }),
    ),
  });

  steps.push({ ...empty, states: {}, note: "Base cases: converting to/from empty string takes i or j edits", table: mkTable(0) });

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= k; j++) {
      if (s1[i - 1] === s2[j - 1]) {
        D[i][j] = D[i - 1][j - 1];
        steps.push({
          ...empty,
          states: {},
          note: `'${s1[i - 1]}' == '${s2[j - 1]}' — free match, copy D[${i - 1}][${j - 1}] = ${D[i][j]}`,
          table: mkTable(i * (k + 1) + j, [i, j], [[i - 1, j - 1]]),
        });
      } else {
        const rep = D[i - 1][j - 1] + 1;
        const del = D[i - 1][j] + 1;
        const ins = D[i][j - 1] + 1;
        D[i][j] = Math.min(rep, del, ins);
        steps.push({
          ...empty,
          states: {},
          note: `'${s1[i - 1]}' vs '${s2[j - 1]}': min( replace=${rep}, delete=${del}, insert=${ins} ) = ${D[i][j]}`,
          table: mkTable(i * (k + 1) + j, [i, j], [[i - 1, j - 1], [i - 1, j], [i, j - 1]]),
        });
      }
    }
  }

  const pathCells: [number, number][] = [];
  let i = m;
  let j = k;
  while (i > 0 || j > 0) {
    pathCells.push([i, j]);
    if (i > 0 && j > 0 && s1[i - 1] === s2[j - 1]) {
      i--;
      j--;
    } else if (i > 0 && j > 0 && D[i][j] === D[i - 1][j - 1] + 1) {
      i--;
      j--;
    } else if (i > 0 && D[i][j] === D[i - 1][j] + 1) {
      i--;
    } else {
      j--;
    }
  }
  pathCells.push([0, 0]);
  steps.push({
    ...empty,
    states: {},
    note: `Minimum edit distance = ${D[m][k]} operation${D[m][k] === 1 ? "" : "s"}`,
    table: mkTable((m + 1) * (k + 1), undefined, [], pathCells),
  });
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
