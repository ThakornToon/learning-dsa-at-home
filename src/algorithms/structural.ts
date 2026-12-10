import type { Edge } from "@xyflow/react";
import type { AlgoStep, NodeVizState, RFNode, StepGraph, StepGraphEdge, StepGraphNode } from "./types";
import { arrayFrom, emptyStep, labelOf, needInput, treeGraph, type TNode } from "./helpers";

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
  const T2 = pivot.right;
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

/** AVL Tree insertion with automatic LL, RR, LR, RL rotations and balance-factor badges. */
export function avlInsert(nodes: RFNode[]): AlgoStep[] {
  const { vals } = arrayFrom(nodes);
  const empty = emptyStep();
  if (vals.length < 1) return needInput("Need at least one numeric node to build an AVL tree");

  interface AvlNode extends TNode {
    h: number;
    left: AvlNode | null;
    right: AvlNode | null;
  }
  const height = (n: AvlNode | null) => (n ? n.h : 0);
  const bf = (n: AvlNode | null) => (n ? height(n.left) - height(n.right) : 0);
  const updateH = (n: AvlNode) => {
    n.h = 1 + Math.max(height(n.left), height(n.right));
  };

  let root: AvlNode | null = null;
  let counter = 0;
  const steps: AlgoStep[] = [];

  const snap = (current: string[], visited: string[], note: string) => {
    const g = treeGraph(root ? [root] : []);
    const states: Record<string, NodeVizState> = {};
    const badges: Record<string, string> = {};
    const walk = (n: AvlNode | null) => {
      if (!n) return;
      const b = bf(n);
      badges[n.id] = `bf:${b > 0 ? `+${b}` : b}`;
      states[n.id] = current.includes(n.id) ? "current" : visited.includes(n.id) ? "visited" : "unvisited";
      walk(n.left);
      walk(n.right);
    };
    walk(root);
    steps.push({ ...empty, states, badges, note, graph: g });
  };

  const rotateRight = (y: AvlNode): AvlNode => {
    const x = y.left!;
    const T2 = x.right;
    x.right = y;
    y.left = T2;
    updateH(y);
    updateH(x);
    return x;
  };
  const rotateLeft = (x: AvlNode): AvlNode => {
    const y = x.right!;
    const T2 = y.left;
    y.left = x;
    x.right = T2;
    updateH(x);
    updateH(y);
    return y;
  };

  const insert = (node: AvlNode | null, v: number, path: string[]): AvlNode => {
    if (!node) {
      const created: AvlNode = { id: `avl${counter++}`, val: v, h: 1, left: null, right: null };
      return created;
    }
    path.push(node.id);
    if (v < (node.val as number)) {
      node.left = insert(node.left, v, path);
    } else {
      node.right = insert(node.right, v, path);
    }
    updateH(node);
    const balance = bf(node);

    // Check 4 rotation cases
    if (balance > 1 && node.left && v < (node.left.val as number)) {
      snap([node.id, node.left.id], path, `Unbalanced at ${node.val} (bf=${balance}, LL case) → right-rotate ${node.val}`);
      return rotateRight(node);
    }
    if (balance < -1 && node.right && v >= (node.right.val as number)) {
      snap([node.id, node.right.id], path, `Unbalanced at ${node.val} (bf=${balance}, RR case) → left-rotate ${node.val}`);
      return rotateLeft(node);
    }
    if (balance > 1 && node.left && v >= (node.left.val as number)) {
      snap([node.id, node.left.id], path, `Unbalanced at ${node.val} (bf=+${balance}, LR case) → left-rotate ${node.left.val}, then right-rotate ${node.val}`);
      node.left = rotateLeft(node.left);
      return rotateRight(node);
    }
    if (balance < -1 && node.right && v < (node.right.val as number)) {
      snap([node.id, node.right.id], path, `Unbalanced at ${node.val} (bf=${balance}, RL case) → right-rotate ${node.right.val}, then left-rotate ${node.val}`);
      node.right = rotateRight(node.right);
      return rotateLeft(node);
    }
    return node;
  };

  for (const v of vals) {
    const path: string[] = [];
    root = insert(root, v, path);
    snap([], path, `Inserted ${v} — tree balanced (all |bf| ≤ 1)`);
  }
  snap([], [], `AVL tree complete from [${vals.join(", ")}]`);
  return steps;
}

/** Binary Min-Heap build via sequential insertions and sift-up swaps, drawn as a binary tree. */
export function binaryHeapBuild(nodes: RFNode[]): AlgoStep[] {
  const { vals } = arrayFrom(nodes);
  const empty = emptyStep();
  if (vals.length < 2) return needInput("Need at least two numeric nodes to build a Binary Min-Heap");

  const heap: number[] = [];
  const steps: AlgoStep[] = [];

  const toTree = (arr: number[]): TNode | null => {
    if (arr.length === 0) return null;
    const nodesArr: TNode[] = arr.map((v, i) => ({
      id: `hp${i}`,
      val: v,
      label: `[${i}]`,
      left: null,
      right: null,
    }));
    for (let i = 0; i < arr.length; i++) {
      const l = 2 * i + 1;
      const r = 2 * i + 2;
      if (l < arr.length) nodesArr[i].left = nodesArr[l];
      if (r < arr.length) nodesArr[i].right = nodesArr[r];
    }
    return nodesArr[0];
  };

  const snap = (active: number[], note: string) => {
    const t = toTree(heap);
    const g = treeGraph(t ? [t] : []);
    const states: Record<string, NodeVizState> = {};
    heap.forEach((_, i) => {
      states[`hp${i}`] = active.includes(i) ? "current" : "visited";
    });
    steps.push({ ...empty, states, note, graph: g, frontier: heap.map(String), frontierLabel: "Array" });
  };

  for (const v of vals) {
    heap.push(v);
    let idx = heap.length - 1;
    snap([idx], `Insert ${v} at index ${idx}`);
    while (idx > 0) {
      const parent = (idx - 1) >> 1;
      if (heap[idx] < heap[parent]) {
        snap([idx, parent], `${heap[idx]} < parent ${heap[parent]} → sift up (swap)`);
        [heap[idx], heap[parent]] = [heap[parent], heap[idx]];
        idx = parent;
        snap([idx], `Swapped — ${heap[idx]} is now at index ${idx}`);
      } else {
        break;
      }
    }
  }
  snap([], `Min-Heap complete — minimum is ${heap[0]} at root [0]`);
  return steps;
}

/** Build a Trie (prefix tree) from nodes carrying `word` (or `label`), then search the first word. */
export function trieInsertSearch(nodes: RFNode[]): AlgoStep[] {
  const empty = emptyStep();
  const words = nodes
    .map((n) => {
      const w = n.data.values.word ?? n.data.values.label ?? n.data.values.seq;
      return typeof w === "string" ? w.trim().toLowerCase() : "";
    })
    .filter((w) => w.length > 0);
  if (words.length < 1) {
    return needInput("Need word nodes carrying `word` (try 'Trie Words (Build & Search)')");
  }

  interface TrNode {
    id: string;
    char: string;
    isEnd: boolean;
    children: Map<string, TrNode>;
  }

  let counter = 0;
  const root: TrNode = { id: `tr${counter++}`, char: "root", isEnd: false, children: new Map() };
  const steps: AlgoStep[] = [];

  const layoutTrie = (r: TrNode): StepGraph => {
    const pos = new Map<string, { x: number; y: number }>();
    const XS = 104;
    const YS = 110;
    let leafCol = 0;

    const assignX = (n: TrNode, depth: number): number => {
      const kids = [...n.children.entries()].sort((a, b) => a[0].localeCompare(b[0])).map((e) => e[1]);
      if (kids.length === 0) {
        const x = 60 + leafCol * XS;
        leafCol++;
        pos.set(n.id, { x, y: 40 + depth * YS });
        return x;
      }
      const xs = kids.map((k) => assignX(k, depth + 1));
      const x = (xs[0] + xs[xs.length - 1]) / 2;
      pos.set(n.id, { x, y: 40 + depth * YS });
      return x;
    };
    assignX(r, 0);

    const gNodes: StepGraphNode[] = [];
    const gEdges: StepGraphEdge[] = [];
    const collect = (n: TrNode) => {
      const p = pos.get(n.id)!;
      gNodes.push({
        id: n.id,
        value: n.char,
        x: p.x,
        y: p.y,
        typeId: "TrieNode",
        values: { char: n.char, isEnd: n.isEnd },
      });
      for (const [ch, child] of [...n.children.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
        gEdges.push({ id: `${n.id}-${child.id}`, source: n.id, target: child.id, sourceHandle: "child", label: ch });
        collect(child);
      }
    };
    collect(r);
    return { nodes: gNodes, edges: gEdges };
  };

  const snap = (activeId: string | null, pathIds: string[], note: string) => {
    const g = layoutTrie(root);
    const states: Record<string, NodeVizState> = {};
    const badges: Record<string, string> = {};
    const walk = (n: TrNode) => {
      if (n.id === activeId) states[n.id] = "current";
      else if (pathIds.includes(n.id)) states[n.id] = "visited";
      else states[n.id] = "unvisited";
      if (n.isEnd) badges[n.id] = "✓";
      for (const c of n.children.values()) walk(c);
    };
    walk(root);
    steps.push({ ...empty, states, badges, note, graph: g });
  };

  snap(root.id, [], `Initialize empty Trie root; inserting ${words.length} word(s)`);

  for (const w of words) {
    let cur = root;
    const path = [root.id];
    snap(root.id, path, `Insert "${w}"`);
    for (const ch of w) {
      if (!cur.children.has(ch)) {
        const created: TrNode = { id: `tr${counter++}`, char: ch, isEnd: false, children: new Map() };
        cur.children.set(ch, created);
        cur = created;
        path.push(cur.id);
        snap(cur.id, path, `Create node '${ch}' under path`);
      } else {
        cur = cur.children.get(ch)!;
        path.push(cur.id);
        snap(cur.id, path, `Reuse existing '${ch}' node`);
      }
    }
    cur.isEnd = true;
    snap(cur.id, path, `Mark '${cur.char}' as end-of-word ✓ for "${w}"`);
  }

  // Search for the middle/last word to demonstrate lookup
  const target = words[Math.floor(words.length / 2)];
  let cur: TrNode | undefined = root;
  const searchPath = [root.id];
  snap(root.id, searchPath, `Search for "${target}" starting at root`);
  for (const ch of target) {
    cur = cur?.children.get(ch);
    if (!cur) break;
    searchPath.push(cur.id);
    snap(cur.id, searchPath, `Follow edge '${ch}'`);
  }
  if (cur?.isEnd) {
    snap(cur.id, searchPath, `Found "${target}"! (isEnd = true ✓)`);
  }
  return steps;
}

/** Segment Tree (Range Sum): builds tree bottom-up/top-down from array, then executes a Range Sum Query. */
export function segmentTree(nodes: RFNode[]): AlgoStep[] {
  const { vals } = arrayFrom(nodes);
  const empty = emptyStep();
  if (vals.length < 2) return needInput("Need at least two numeric nodes (try 'Array (unsorted)')");

  const n = vals.length;
  interface SegNode extends TNode {
    l: number;
    r: number;
    sum: number;
    left: SegNode | null;
    right: SegNode | null;
  }

  let counter = 0;
  const steps: AlgoStep[] = [];
  const allNodes: SegNode[] = [];

  const buildStruct = (l: number, r: number): SegNode => {
    const id = `seg${counter++}`;
    if (l === r) {
      const node: SegNode = { id, val: vals[l], label: `[${l}]`, l, r, sum: vals[l], left: null, right: null };
      allNodes.push(node);
      return node;
    }
    const mid = (l + r) >> 1;
    const left = buildStruct(l, mid);
    const right = buildStruct(mid + 1, r);
    const node: SegNode = { id, val: "·", label: `[${l}..${r}]`, l, r, sum: left.sum + right.sum, left, right };
    allNodes.push(node);
    return node;
  };

  const root = buildStruct(0, n - 1);
  const computed = new Set<string>();

  const snap = (active: string[], queried: string[], note: string, frontier: string[] = [], frontierLabel = "") => {
    // Sync display values
    const sync = (nd: SegNode | null) => {
      if (!nd) return;
      nd.val = computed.has(nd.id) ? nd.sum : nd.l === nd.r ? nd.sum : "?";
      sync(nd.left);
      sync(nd.right);
    };
    sync(root);
    const g = treeGraph([root]);
    const states: Record<string, NodeVizState> = {};
    for (const nd of allNodes) {
      if (active.includes(nd.id)) states[nd.id] = "current";
      else if (queried.includes(nd.id)) states[nd.id] = "visited";
      else if (computed.has(nd.id)) states[nd.id] = "frontier";
      else states[nd.id] = "unvisited";
    }
    steps.push({ ...empty, states, note, graph: g, frontier, frontierLabel });
  };

  const buildStep = (nd: SegNode) => {
    if (nd.l === nd.r) {
      computed.add(nd.id);
      snap([nd.id], [], `Leaf [${nd.l}] = ${nd.sum}`);
      return;
    }
    buildStep(nd.left!);
    buildStep(nd.right!);
    computed.add(nd.id);
    snap([nd.id], [], `Combine [${nd.l}..${nd.r}]: ${nd.left!.sum} + ${nd.right!.sum} = ${nd.sum}`);
  };

  snap([], [], `Build Segment Tree over [${vals.join(", ")}]`);
  buildStep(root);

  // Run a Range Sum Query on [ql..qr]
  const ql = Math.min(1, n - 1);
  const qr = Math.max(ql, n - 2);
  const used: string[] = [];
  const terms: string[] = [];

  const query = (nd: SegNode | null): number => {
    if (!nd || nd.r < ql || nd.l > qr) return 0;
    if (ql <= nd.l && nd.r <= qr) {
      used.push(nd.id);
      terms.push(`${nd.label}:${nd.sum}`);
      snap([nd.id], used, `Range ${nd.label} fully inside [${ql}..${qr}] → take ${nd.sum}`, terms, "Sum terms");
      return nd.sum;
    }
    snap([nd.id], used, `Range ${nd.label} partially overlaps [${ql}..${qr}] → split`, terms, "Sum terms");
    return query(nd.left) + query(nd.right);
  };

  snap([], [], `Query sum on range [${ql}..${qr}]`);
  const ans = query(root);
  snap([], used, `Range Sum [${ql}..${qr}] = ${ans} (${terms.join(" + ")})`, terms, "Sum terms");
  return steps;
}
