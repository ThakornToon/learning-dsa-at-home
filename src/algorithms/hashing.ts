import type { AlgoStep, DpCell, DpTable, NodeVizState, RFNode } from "./types";
import { arrayFrom, emptyStep, needInput } from "./helpers";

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

/** LRU Cache simulation (capacity = 3) over a sequence of numeric requests (plus a repeat hit). */
export function lruCache(nodes: RFNode[]): AlgoStep[] {
  const { ids, vals } = arrayFrom(nodes);
  const empty = emptyStep();
  if (vals.length < 1) return needInput("Need a row of numeric nodes (access sequence)");

  const CAP = 3;
  // Replay the input sequence plus a couple of repeat accesses to demonstrate cache hits clearly
  const requests = vals.length >= 2 ? [...vals, vals[0], vals[vals.length - 1]] : vals;
  const cache: number[] = []; // index 0 = MRU, end = LRU
  let hits = 0;
  let misses = 0;
  const steps: AlgoStep[] = [];
  const colHeaders = ["MRU (0)", "1", "LRU (2)"];

  const mkTable = (caption: string, activeIdx?: number, evicted?: number): DpTable => ({
    caption,
    cornerLabel: "slot",
    colHeaders,
    rowHeaders: ["key", "stats"],
    rows: [
      Array.from({ length: CAP }, (_, i) => ({
        text: i < cache.length ? String(cache[i]) : "·",
        state: i === activeIdx ? "active" : undefined,
      })),
      [
        { text: `H:${hits}`, state: "path" },
        { text: `M:${misses}`, state: "dep" },
        { text: evicted !== undefined ? `Ev:${evicted}` : "—", state: evicted !== undefined ? "pivot" : undefined },
      ],
    ],
  });

  const nodeStates = (curIdx?: number): Record<string, NodeVizState> => {
    const st: Record<string, NodeVizState> = {};
    ids.forEach((id, i) => {
      if (i === curIdx) st[id] = "current";
      else if (cache.includes(vals[i])) st[id] = "visited";
      else st[id] = "unvisited";
    });
    return st;
  };

  steps.push({
    ...empty,
    states: nodeStates(),
    note: `LRU Cache (capacity ${CAP}) — MRU on left, LRU on right`,
    table: mkTable("Empty LRU cache"),
  });

  requests.forEach((key, stepIdx) => {
    const srcIdx = stepIdx < vals.length ? stepIdx : key === vals[0] ? 0 : vals.length - 1;
    const found = cache.indexOf(key);
    if (found !== -1) {
      hits++;
      cache.splice(found, 1);
      cache.unshift(key);
      steps.push({
        ...empty,
        states: nodeStates(srcIdx),
        note: `Access ${key} → HIT! Move ${key} to MRU (front)`,
        table: mkTable(`HIT ${key}`, 0),
        frontier: cache.map(String),
        frontierLabel: "MRU→LRU",
      });
    } else {
      misses++;
      let evicted: number | undefined;
      if (cache.length >= CAP) evicted = cache.pop();
      cache.unshift(key);
      steps.push({
        ...empty,
        states: nodeStates(srcIdx),
        note:
          evicted !== undefined
            ? `Access ${key} → MISS! Cache full — evict LRU (${evicted}), insert ${key} at MRU`
            : `Access ${key} → MISS! Insert ${key} at MRU`,
        table: mkTable(`MISS ${key}`, 0, evicted),
        frontier: cache.map(String),
        frontierLabel: "MRU→LRU",
      });
    }
  });

  steps.push({
    ...empty,
    states: nodeStates(),
    note: `Done — ${hits} hit${hits === 1 ? "" : "s"}, ${misses} miss${misses === 1 ? "" : "es"}`,
    table: mkTable("Final LRU cache state"),
    frontier: cache.map(String),
    frontierLabel: "MRU→LRU",
  });
  return steps;
}
