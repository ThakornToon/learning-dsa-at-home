import type { DsaDocument } from "../model/types";

/** Category headings for the Examples menu (keys must match EXAMPLES). */
export const EXAMPLE_GROUPS: { label: string; items: string[] }[] = [
  {
    label: "Data structures",
    items: [
      "Singly Linked List",
      "Doubly Linked List",
      "Circular Linked List",
      "Binary Tree",
      "Trie (Prefix Tree)",
      "Stack",
      "Queue",
      "Hash Table",
      "Rich Node (object + array)",
    ],
  },
  {
    label: "Graphs",
    items: [
      "Adjacency List",
      "Weighted Graph",
      "Directed Graph (SCC)",
      "Course Prerequisites (DAG)",
      "Negative-weight Graph (Bellman-Ford)",
    ],
  },
  {
    label: "Algorithm inputs",
    items: [
      "Array (unsorted)",
      "Sorted Array (Binary Search)",
      "Knapsack (items + capacity)",
      "Coin Change (coins + amount)",
      "Sequence Alignment",
      "String Matching (KMP)",
      "Intervals (scheduling)",
      "Huffman (symbol frequencies)",
      "Trie Words (Build & Search)",
    ],
  },
];

/** Ready-made documents users can load from the top bar. */
export const EXAMPLES: Record<string, DsaDocument> = {
  "Singly Linked List": {
    version: 1,
    nodeTypes: {},
    nodes: [
      { id: "n_1", type: "ListNode", position: { x: 60, y: 160 }, data: { values: { value: 10 } } },
      { id: "n_2", type: "ListNode", position: { x: 260, y: 160 }, data: { values: { value: 20 } } },
      { id: "n_3", type: "ListNode", position: { x: 460, y: 160 }, data: { values: { value: 30 } } },
    ],
    edges: [
      { id: "e_1", source: "n_1", sourceHandle: "next", target: "n_2", targetHandle: "in" },
      { id: "e_2", source: "n_2", sourceHandle: "next", target: "n_3", targetHandle: "in" },
    ],
  },

  "Doubly Linked List": {
    version: 1,
    nodeTypes: {},
    nodes: [
      { id: "n_1", type: "DListNode", position: { x: 60, y: 160 }, data: { values: { value: 10 } } },
      { id: "n_2", type: "DListNode", position: { x: 280, y: 160 }, data: { values: { value: 20 } } },
      { id: "n_3", type: "DListNode", position: { x: 500, y: 160 }, data: { values: { value: 30 } } },
    ],
    edges: [
      { id: "e_1", source: "n_1", sourceHandle: "next", target: "n_2", targetHandle: "in", label: "next" },
      { id: "e_2", source: "n_2", sourceHandle: "prev", target: "n_1", targetHandle: "in", label: "prev" },
      { id: "e_3", source: "n_2", sourceHandle: "next", target: "n_3", targetHandle: "in", label: "next" },
      { id: "e_4", source: "n_3", sourceHandle: "prev", target: "n_2", targetHandle: "in", label: "prev" },
    ],
  },

  "Circular Linked List": {
    version: 1,
    nodeTypes: {},
    nodes: [
      { id: "n_1", type: "ListNode", position: { x: 100, y: 100 }, data: { values: { value: 10 } } },
      { id: "n_2", type: "ListNode", position: { x: 320, y: 100 }, data: { values: { value: 20 } } },
      { id: "n_3", type: "ListNode", position: { x: 320, y: 260 }, data: { values: { value: 30 } } },
      { id: "n_4", type: "ListNode", position: { x: 100, y: 260 }, data: { values: { value: 40 } } },
    ],
    edges: [
      { id: "e_1", source: "n_1", sourceHandle: "next", target: "n_2", targetHandle: "in" },
      { id: "e_2", source: "n_2", sourceHandle: "next", target: "n_3", targetHandle: "in" },
      { id: "e_3", source: "n_3", sourceHandle: "next", target: "n_4", targetHandle: "in" },
      { id: "e_4", source: "n_4", sourceHandle: "next", target: "n_1", targetHandle: "in", label: "wrap" },
    ],
  },

  "Trie (Prefix Tree)": {
    version: 1,
    nodeTypes: {},
    nodes: [
      { id: "r", type: "TrieNode", position: { x: 280, y: 40 }, data: { values: { char: "root", isEnd: false } } },
      { id: "c", type: "TrieNode", position: { x: 160, y: 160 }, data: { values: { char: "C", isEnd: false } } },
      { id: "d", type: "TrieNode", position: { x: 400, y: 160 }, data: { values: { char: "D", isEnd: false } } },
      { id: "ca", type: "TrieNode", position: { x: 160, y: 280 }, data: { values: { char: "A", isEnd: false } } },
      { id: "do", type: "TrieNode", position: { x: 400, y: 280 }, data: { values: { char: "O", isEnd: false } } },
      { id: "cat", type: "TrieNode", position: { x: 80, y: 400 }, data: { values: { char: "T", isEnd: true } } },
      { id: "car", type: "TrieNode", position: { x: 240, y: 400 }, data: { values: { char: "R", isEnd: true } } },
      { id: "dog", type: "TrieNode", position: { x: 400, y: 400 }, data: { values: { char: "G", isEnd: true } } },
    ],
    edges: [
      { id: "e_1", source: "r", sourceHandle: "child", target: "c", targetHandle: "in", label: "c" },
      { id: "e_2", source: "r", sourceHandle: "child", target: "d", targetHandle: "in", label: "d" },
      { id: "e_3", source: "c", sourceHandle: "child", target: "ca", targetHandle: "in", label: "a" },
      { id: "e_4", source: "d", sourceHandle: "child", target: "do", targetHandle: "in", label: "o" },
      { id: "e_5", source: "ca", sourceHandle: "child", target: "cat", targetHandle: "in", label: "t" },
      { id: "e_6", source: "ca", sourceHandle: "child", target: "car", targetHandle: "in", label: "r" },
      { id: "e_7", source: "do", sourceHandle: "child", target: "dog", targetHandle: "in", label: "g" },
    ],
  },

  "Binary Tree": {
    version: 1,
    nodeTypes: {},
    nodes: [
      { id: "n_1", type: "TreeNode", position: { x: 300, y: 40 }, data: { values: { value: 8, label: "root" } } },
      { id: "n_2", type: "TreeNode", position: { x: 160, y: 200 }, data: { values: { value: 3, label: "" } } },
      { id: "n_3", type: "TreeNode", position: { x: 440, y: 200 }, data: { values: { value: 10, label: "" } } },
      { id: "n_4", type: "TreeNode", position: { x: 80, y: 360 }, data: { values: { value: 1, label: "" } } },
      { id: "n_5", type: "TreeNode", position: { x: 250, y: 360 }, data: { values: { value: 6, label: "" } } },
    ],
    edges: [
      { id: "e_1", source: "n_1", sourceHandle: "left", target: "n_2", targetHandle: "in" },
      { id: "e_2", source: "n_1", sourceHandle: "right", target: "n_3", targetHandle: "in" },
      { id: "e_3", source: "n_2", sourceHandle: "left", target: "n_4", targetHandle: "in" },
      { id: "e_4", source: "n_2", sourceHandle: "right", target: "n_5", targetHandle: "in" },
    ],
  },

  // Demonstrates rich fields: an object with nested fields + an array of strings.
  "Rich Node (object + array)": {
    version: 1,
    nodeTypes: {
      RecordNode: {
        id: "RecordNode",
        label: "Record Node",
        color: "#0ea5e9",
        shape: "rounded",
        fields: [
          { name: "key", type: "string", default: "" },
          {
            name: "payload",
            type: "object",
            fields: [
              { name: "id", type: "number", default: 0 },
              { name: "name", type: "string", default: "" },
              { name: "active", type: "boolean", default: true },
            ],
          },
          { name: "tags", type: "array", itemType: "string" },
        ],
        ports: [{ name: "next", max: 1, side: "right" }],
      },
    },
    nodes: [
      {
        id: "n_1",
        type: "RecordNode",
        position: { x: 80, y: 120 },
        data: {
          values: {
            key: "user:1",
            payload: { id: 1, name: "Ada", active: true },
            tags: ["admin", "beta"],
          },
        },
      },
      {
        id: "n_2",
        type: "RecordNode",
        position: { x: 380, y: 120 },
        data: {
          values: {
            key: "user:2",
            payload: { id: 2, name: "Linus", active: false },
            tags: ["user"],
          },
        },
      },
    ],
    edges: [{ id: "e_1", source: "n_1", sourceHandle: "next", target: "n_2", targetHandle: "in" }],
  },

  // Unsorted array — a row of ArrayCells to run the sorting animations on.
  "Array (unsorted)": {
    version: 1,
    nodeTypes: {},
    nodes: [
      { id: "n_1", type: "ArrayCell", position: { x: 40, y: 160 }, data: { values: { value: 5, index: 0 } } },
      { id: "n_2", type: "ArrayCell", position: { x: 200, y: 160 }, data: { values: { value: 2, index: 1 } } },
      { id: "n_3", type: "ArrayCell", position: { x: 360, y: 160 }, data: { values: { value: 8, index: 2 } } },
      { id: "n_4", type: "ArrayCell", position: { x: 520, y: 160 }, data: { values: { value: 1, index: 3 } } },
      { id: "n_5", type: "ArrayCell", position: { x: 680, y: 160 }, data: { values: { value: 6, index: 4 } } },
      { id: "n_6", type: "ArrayCell", position: { x: 840, y: 160 }, data: { values: { value: 3, index: 5 } } },
    ],
    edges: [],
  },

  // Stack — StackFrame nodes chained top→bottom via the `below` port.
  Stack: {
    version: 1,
    nodeTypes: {},
    nodes: [
      { id: "n_1", type: "StackFrame", position: { x: 200, y: 60 }, data: { values: { value: 30 } } },
      { id: "n_2", type: "StackFrame", position: { x: 200, y: 175 }, data: { values: { value: 20 } } },
      { id: "n_3", type: "StackFrame", position: { x: 200, y: 290 }, data: { values: { value: 10 } } },
    ],
    edges: [
      { id: "e_1", source: "n_1", sourceHandle: "below", target: "n_2", targetHandle: "in", label: "top" },
      { id: "e_2", source: "n_2", sourceHandle: "below", target: "n_3", targetHandle: "in" },
    ],
  },

  // Queue — ListNodes front→rear.
  Queue: {
    version: 1,
    nodeTypes: {},
    nodes: [
      { id: "n_1", type: "ListNode", position: { x: 60, y: 140 }, data: { values: { value: 5 } } },
      { id: "n_2", type: "ListNode", position: { x: 240, y: 140 }, data: { values: { value: 8 } } },
      { id: "n_3", type: "ListNode", position: { x: 420, y: 140 }, data: { values: { value: 12 } } },
      { id: "n_4", type: "ListNode", position: { x: 600, y: 140 }, data: { values: { value: 3 } } },
    ],
    edges: [
      { id: "e_1", source: "n_1", sourceHandle: "next", target: "n_2", targetHandle: "in", label: "front" },
      { id: "e_2", source: "n_2", sourceHandle: "next", target: "n_3", targetHandle: "in" },
      { id: "e_3", source: "n_3", sourceHandle: "next", target: "n_4", targetHandle: "in", label: "rear" },
    ],
  },

  // Hash table (open addressing) — ArrayCells as slots; h(k) = k mod 7.
  "Hash Table": {
    version: 1,
    nodeTypes: {},
    nodes: [
      { id: "n_1", type: "ArrayCell", position: { x: 220, y: 40 }, data: { values: { value: 0, index: 0 } } },
      { id: "n_2", type: "ArrayCell", position: { x: 220, y: 110 }, data: { values: { value: 8, index: 1 } } },
      { id: "n_3", type: "ArrayCell", position: { x: 220, y: 180 }, data: { values: { value: 15, index: 2 } } },
      { id: "n_4", type: "ArrayCell", position: { x: 220, y: 250 }, data: { values: { value: 3, index: 3 } } },
      { id: "n_5", type: "ArrayCell", position: { x: 220, y: 320 }, data: { values: { value: 0, index: 4 } } },
      { id: "n_6", type: "ArrayCell", position: { x: 220, y: 390 }, data: { values: { value: 0, index: 5 } } },
      { id: "n_7", type: "ArrayCell", position: { x: 220, y: 460 }, data: { values: { value: 20, index: 6 } } },
    ],
    edges: [],
  },

  // Adjacency list — GraphVertex (out) → chain of neighbour ListNodes.
  "Adjacency List": {
    version: 1,
    nodeTypes: {},
    nodes: [
      { id: "v0", type: "GraphVertex", position: { x: 60, y: 70 }, data: { values: { value: 0, label: "A" } } },
      { id: "v1", type: "GraphVertex", position: { x: 60, y: 210 }, data: { values: { value: 1, label: "B" } } },
      { id: "v2", type: "GraphVertex", position: { x: 60, y: 350 }, data: { values: { value: 2, label: "C" } } },
      { id: "a0", type: "ListNode", position: { x: 300, y: 80 }, data: { values: { value: 1 } } },
      { id: "a1", type: "ListNode", position: { x: 470, y: 80 }, data: { values: { value: 2 } } },
      { id: "b0", type: "ListNode", position: { x: 300, y: 220 }, data: { values: { value: 0 } } },
      { id: "b1", type: "ListNode", position: { x: 470, y: 220 }, data: { values: { value: 2 } } },
      { id: "c0", type: "ListNode", position: { x: 300, y: 360 }, data: { values: { value: 0 } } },
      { id: "c1", type: "ListNode", position: { x: 470, y: 360 }, data: { values: { value: 1 } } },
    ],
    edges: [
      { id: "e_1", source: "v0", sourceHandle: "out", target: "a0", targetHandle: "in" },
      { id: "e_2", source: "a0", sourceHandle: "next", target: "a1", targetHandle: "in" },
      { id: "e_3", source: "v1", sourceHandle: "out", target: "b0", targetHandle: "in" },
      { id: "e_4", source: "b0", sourceHandle: "next", target: "b1", targetHandle: "in" },
      { id: "e_5", source: "v2", sourceHandle: "out", target: "c0", targetHandle: "in" },
      { id: "e_6", source: "c0", sourceHandle: "next", target: "c1", targetHandle: "in" },
    ],
  },

  // Weighted graph — undirected edges whose labels are the weights (for Dijkstra).
  "Weighted Graph": {
    version: 1,
    nodeTypes: {},
    nodes: [
      { id: "a", type: "GraphVertex", position: { x: 80, y: 220 }, data: { values: { value: 0, label: "A" } } },
      { id: "b", type: "GraphVertex", position: { x: 340, y: 80 }, data: { values: { value: 1, label: "B" } } },
      { id: "c", type: "GraphVertex", position: { x: 340, y: 360 }, data: { values: { value: 2, label: "C" } } },
      { id: "d", type: "GraphVertex", position: { x: 600, y: 180 }, data: { values: { value: 3, label: "D" } } },
      { id: "e", type: "GraphVertex", position: { x: 820, y: 320 }, data: { values: { value: 4, label: "E" } } },
    ],
    edges: [
      { id: "e_1", source: "a", sourceHandle: "out", target: "b", targetHandle: "in", label: "4", directed: false },
      { id: "e_2", source: "a", sourceHandle: "out", target: "c", targetHandle: "in", label: "1", directed: false },
      { id: "e_3", source: "c", sourceHandle: "out", target: "b", targetHandle: "in", label: "2", directed: false },
      { id: "e_4", source: "b", sourceHandle: "out", target: "d", targetHandle: "in", label: "5", directed: false },
      { id: "e_5", source: "c", sourceHandle: "out", target: "d", targetHandle: "in", label: "8", directed: false },
      { id: "e_6", source: "d", sourceHandle: "out", target: "e", targetHandle: "in", label: "3", directed: false },
      { id: "e_7", source: "c", sourceHandle: "out", target: "e", targetHandle: "in", label: "10", directed: false },
    ],
  },

  // Directed graph with two cycles → two strongly connected components (try SCC).
  "Directed Graph (SCC)": {
    version: 1,
    nodeTypes: {},
    nodes: [
      { id: "a", type: "GraphVertex", position: { x: 100, y: 100 }, data: { values: { value: 0, label: "A" } } },
      { id: "b", type: "GraphVertex", position: { x: 320, y: 60 }, data: { values: { value: 1, label: "B" } } },
      { id: "c", type: "GraphVertex", position: { x: 220, y: 280 }, data: { values: { value: 2, label: "C" } } },
      { id: "d", type: "GraphVertex", position: { x: 560, y: 120 }, data: { values: { value: 3, label: "D" } } },
      { id: "e", type: "GraphVertex", position: { x: 560, y: 320 }, data: { values: { value: 4, label: "E" } } },
    ],
    edges: [
      { id: "e_1", source: "a", sourceHandle: "out", target: "b", targetHandle: "in" },
      { id: "e_2", source: "b", sourceHandle: "out", target: "c", targetHandle: "in" },
      { id: "e_3", source: "c", sourceHandle: "out", target: "a", targetHandle: "in" },
      { id: "e_4", source: "b", sourceHandle: "out", target: "d", targetHandle: "in" },
      { id: "e_5", source: "d", sourceHandle: "out", target: "e", targetHandle: "in" },
      { id: "e_6", source: "e", sourceHandle: "out", target: "d", targetHandle: "in" },
    ],
  },

  // Acyclic directed graph of course prerequisites (try Topological sort).
  "Course Prerequisites (DAG)": {
    version: 1,
    nodeTypes: {},
    nodes: [
      { id: "intro", type: "GraphVertex", position: { x: 80, y: 200 }, data: { values: { value: 0, label: "Intro" } } },
      { id: "data", type: "GraphVertex", position: { x: 320, y: 80 }, data: { values: { value: 1, label: "Data Struct" } } },
      { id: "algo", type: "GraphVertex", position: { x: 320, y: 320 }, data: { values: { value: 2, label: "Algorithms" } } },
      { id: "os", type: "GraphVertex", position: { x: 580, y: 160 }, data: { values: { value: 3, label: "OS" } } },
      { id: "db", type: "GraphVertex", position: { x: 580, y: 360 }, data: { values: { value: 4, label: "Databases" } } },
      { id: "capstone", type: "GraphVertex", position: { x: 840, y: 240 }, data: { values: { value: 5, label: "Capstone" } } },
    ],
    edges: [
      { id: "e_1", source: "intro", sourceHandle: "out", target: "data", targetHandle: "in" },
      { id: "e_2", source: "intro", sourceHandle: "out", target: "algo", targetHandle: "in" },
      { id: "e_3", source: "data", sourceHandle: "out", target: "os", targetHandle: "in" },
      { id: "e_4", source: "data", sourceHandle: "out", target: "db", targetHandle: "in" },
      { id: "e_5", source: "algo", sourceHandle: "out", target: "db", targetHandle: "in" },
      { id: "e_6", source: "os", sourceHandle: "out", target: "capstone", targetHandle: "in" },
      { id: "e_7", source: "db", sourceHandle: "out", target: "capstone", targetHandle: "in" },
    ],
  },

  // Directed graph with a negative edge (A→B = −3) but no negative cycle (try Bellman-Ford).
  "Negative-weight Graph (Bellman-Ford)": {
    version: 1,
    nodeTypes: {},
    nodes: [
      { id: "s", type: "GraphVertex", position: { x: 80, y: 200 }, data: { values: { value: 0, label: "S" } } },
      { id: "a", type: "GraphVertex", position: { x: 320, y: 80 }, data: { values: { value: 1, label: "A" } } },
      { id: "b", type: "GraphVertex", position: { x: 320, y: 320 }, data: { values: { value: 2, label: "B" } } },
      { id: "c", type: "GraphVertex", position: { x: 580, y: 200 }, data: { values: { value: 3, label: "C" } } },
    ],
    edges: [
      { id: "e_1", source: "s", sourceHandle: "out", target: "a", targetHandle: "in", label: "4" },
      { id: "e_2", source: "s", sourceHandle: "out", target: "b", targetHandle: "in", label: "5" },
      { id: "e_3", source: "a", sourceHandle: "out", target: "b", targetHandle: "in", label: "-3" },
      { id: "e_4", source: "b", sourceHandle: "out", target: "c", targetHandle: "in", label: "4" },
      { id: "e_5", source: "a", sourceHandle: "out", target: "c", targetHandle: "in", label: "6" },
    ],
  },

  // Items (weight, value) plus a capacity node (try 0/1 Knapsack).
  "Knapsack (items + capacity)": {
    version: 1,
    nodeTypes: {
      KnapItem: {
        id: "KnapItem",
        label: "Item",
        color: "#8b5cf6",
        shape: "rounded",
        fields: [
          { name: "label", type: "string", default: "" },
          { name: "weight", type: "number", default: 0 },
          { name: "value", type: "number", default: 0 },
        ],
        ports: [],
      },
      KnapCapacity: {
        id: "KnapCapacity",
        label: "Capacity",
        color: "#0ea5e9",
        shape: "square",
        fields: [{ name: "capacity", type: "number", default: 0 }],
        ports: [],
      },
    },
    nodes: [
      { id: "cap", type: "KnapCapacity", position: { x: 80, y: 60 }, data: { values: { capacity: 7 } } },
      { id: "a", type: "KnapItem", position: { x: 80, y: 200 }, data: { values: { label: "A", weight: 1, value: 1 } } },
      { id: "b", type: "KnapItem", position: { x: 300, y: 200 }, data: { values: { label: "B", weight: 3, value: 4 } } },
      { id: "c", type: "KnapItem", position: { x: 520, y: 200 }, data: { values: { label: "C", weight: 4, value: 5 } } },
      { id: "d", type: "KnapItem", position: { x: 740, y: 200 }, data: { values: { label: "D", weight: 5, value: 7 } } },
    ],
    edges: [],
  },

  // Two DNA-like strings (try Sequence alignment).
  "Sequence Alignment": {
    version: 1,
    nodeTypes: {
      SeqNode: {
        id: "SeqNode",
        label: "Sequence",
        color: "#0ea5e9",
        shape: "rounded",
        fields: [{ name: "seq", type: "string", default: "" }],
        ports: [],
      },
    },
    nodes: [
      { id: "x", type: "SeqNode", position: { x: 120, y: 120 }, data: { values: { seq: "AGTACG" } } },
      { id: "y", type: "SeqNode", position: { x: 120, y: 280 }, data: { values: { seq: "ACATAG" } } },
    ],
    edges: [],
  },

  // Intervals with start/finish times (try Interval scheduling).
  "Intervals (scheduling)": {
    version: 1,
    nodeTypes: {
      IntervalNode: {
        id: "IntervalNode",
        label: "Interval",
        color: "#f59e0b",
        shape: "rounded",
        fields: [
          { name: "label", type: "string", default: "" },
          { name: "start", type: "number", default: 0 },
          { name: "finish", type: "number", default: 0 },
        ],
        ports: [],
      },
    },
    nodes: [
      { id: "i1", type: "IntervalNode", position: { x: 80, y: 120 }, data: { values: { label: "I1", start: 1, finish: 3 } } },
      { id: "i2", type: "IntervalNode", position: { x: 300, y: 120 }, data: { values: { label: "I2", start: 2, finish: 4 } } },
      { id: "i3", type: "IntervalNode", position: { x: 520, y: 120 }, data: { values: { label: "I3", start: 3, finish: 5 } } },
      { id: "i4", type: "IntervalNode", position: { x: 740, y: 120 }, data: { values: { label: "I4", start: 4, finish: 6 } } },
      { id: "i5", type: "IntervalNode", position: { x: 300, y: 300 }, data: { values: { label: "I5", start: 5, finish: 7 } } },
      { id: "i6", type: "IntervalNode", position: { x: 520, y: 300 }, data: { values: { label: "I6", start: 0, finish: 6 } } },
    ],
    edges: [],
  },

  // Symbol frequencies for a prefix code (try Huffman coding).
  "Huffman (symbol frequencies)": {
    version: 1,
    nodeTypes: {
      HuffSymbol: {
        id: "HuffSymbol",
        label: "Symbol",
        color: "#8b5cf6",
        shape: "circle",
        fields: [
          { name: "label", type: "string", default: "" },
          { name: "value", type: "number", default: 0 },
        ],
        ports: [],
      },
    },
    nodes: [
      { id: "a", type: "HuffSymbol", position: { x: 80, y: 160 }, data: { values: { label: "A", value: 8 } } },
      { id: "b", type: "HuffSymbol", position: { x: 240, y: 160 }, data: { values: { label: "B", value: 5 } } },
      { id: "c", type: "HuffSymbol", position: { x: 400, y: 160 }, data: { values: { label: "C", value: 3 } } },
      { id: "d", type: "HuffSymbol", position: { x: 560, y: 160 }, data: { values: { label: "D", value: 2 } } },
      { id: "e", type: "HuffSymbol", position: { x: 720, y: 160 }, data: { values: { label: "E", value: 1 } } },
    ],
    edges: [],
  },

  "Sorted Array (Binary Search)": {
    version: 1,
    nodeTypes: {},
    nodes: [
      { id: "n_1", type: "ArrayCell", position: { x: 40, y: 160 }, data: { values: { value: 2, index: 0 } } },
      { id: "n_2", type: "ArrayCell", position: { x: 180, y: 160 }, data: { values: { value: 5, index: 1 } } },
      { id: "n_3", type: "ArrayCell", position: { x: 320, y: 160 }, data: { values: { value: 8, index: 2 } } },
      { id: "n_4", type: "ArrayCell", position: { x: 460, y: 160 }, data: { values: { value: 12, index: 3 } } },
      { id: "n_5", type: "ArrayCell", position: { x: 600, y: 160 }, data: { values: { value: 16, index: 4 } } },
      { id: "n_6", type: "ArrayCell", position: { x: 740, y: 160 }, data: { values: { value: 23, index: 5 } } },
      { id: "n_7", type: "ArrayCell", position: { x: 880, y: 160 }, data: { values: { value: 38, index: 6 } } },
      { id: "n_8", type: "ArrayCell", position: { x: 1020, y: 160 }, data: { values: { value: 56, index: 7 } } },
    ],
    edges: [],
  },

  "Coin Change (coins + amount)": {
    version: 1,
    nodeTypes: {
      CoinNode: {
        id: "CoinNode",
        label: "Coin",
        color: "#f59e0b",
        shape: "circle",
        fields: [{ name: "coin", type: "number", default: 1 }],
        ports: [],
      },
      TargetAmount: {
        id: "TargetAmount",
        label: "Target",
        color: "#0ea5e9",
        shape: "square",
        fields: [{ name: "amount", type: "number", default: 6 }],
        ports: [],
      },
    },
    nodes: [
      { id: "amt", type: "TargetAmount", position: { x: 80, y: 60 }, data: { values: { amount: 6 } } },
      { id: "c1", type: "CoinNode", position: { x: 80, y: 200 }, data: { values: { coin: 1 } } },
      { id: "c2", type: "CoinNode", position: { x: 240, y: 200 }, data: { values: { coin: 3 } } },
      { id: "c3", type: "CoinNode", position: { x: 400, y: 200 }, data: { values: { coin: 4 } } },
    ],
    edges: [],
  },

  "String Matching (KMP)": {
    version: 1,
    nodeTypes: {
      TextString: {
        id: "TextString",
        label: "Text",
        color: "#4f7cff",
        shape: "rounded",
        fields: [{ name: "text", type: "string", default: "" }],
        ports: [],
      },
      PatternString: {
        id: "PatternString",
        label: "Pattern",
        color: "#ec4899",
        shape: "rounded",
        fields: [{ name: "pattern", type: "string", default: "" }],
        ports: [],
      },
    },
    nodes: [
      { id: "txt", type: "TextString", position: { x: 120, y: 120 }, data: { values: { text: "ABABDABACDABABCABAB" } } },
      { id: "pat", type: "PatternString", position: { x: 120, y: 260 }, data: { values: { pattern: "ABABCABAB" } } },
    ],
    edges: [],
  },

  "Trie Words (Build & Search)": {
    version: 1,
    nodeTypes: {
      WordItem: {
        id: "WordItem",
        label: "Word",
        color: "#ec4899",
        shape: "rounded",
        fields: [{ name: "word", type: "string", default: "" }],
        ports: [],
      },
    },
    nodes: [
      { id: "w1", type: "WordItem", position: { x: 60, y: 160 }, data: { values: { word: "cat" } } },
      { id: "w2", type: "WordItem", position: { x: 220, y: 160 }, data: { values: { word: "car" } } },
      { id: "w3", type: "WordItem", position: { x: 380, y: 160 }, data: { values: { word: "card" } } },
      { id: "w4", type: "WordItem", position: { x: 540, y: 160 }, data: { values: { word: "dog" } } },
      { id: "w5", type: "WordItem", position: { x: 700, y: 160 }, data: { values: { word: "dot" } } },
    ],
    edges: [],
  },
};
