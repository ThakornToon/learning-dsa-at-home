import type { DsaDocument } from "../model/types";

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
};
