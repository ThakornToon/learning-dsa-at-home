import type { NodeTypeDef } from "./types";

/** Node types shipped with the app. Users can copy or edit these freely. */
export const BUILTIN_NODE_TYPES: Record<string, NodeTypeDef> = {
  ArrayCell: {
    id: "ArrayCell",
    label: "Array Cell",
    color: "#8b5cf6",
    shape: "square",
    fields: [
      { name: "value", type: "number", default: 0 },
      { name: "index", type: "number", default: 0 },
    ],
    ports: [],
  },
  ListNode: {
    id: "ListNode",
    label: "List Node",
    color: "#22aa77",
    shape: "square",
    fields: [{ name: "value", type: "number", default: 0 }],
    ports: [{ name: "next", max: 1, side: "right" }],
  },
  DListNode: {
    id: "DListNode",
    label: "Doubly List Node",
    color: "#0ea5e9",
    shape: "square",
    fields: [{ name: "value", type: "number", default: 0 }],
    ports: [
      { name: "prev", max: 1, side: "left" },
      { name: "next", max: 1, side: "right" },
    ],
  },
  TreeNode: {
    id: "TreeNode",
    label: "Tree Node",
    color: "#4f7cff",
    shape: "rounded",
    fields: [
      { name: "value", type: "number", default: 0 },
      { name: "label", type: "string", default: "" },
    ],
    ports: [
      { name: "left", max: 1, side: "bottom" },
      { name: "right", max: 1, side: "bottom" },
    ],
  },
  GraphVertex: {
    id: "GraphVertex",
    label: "Graph Vertex",
    color: "#f59e0b",
    shape: "circle",
    fields: [
      { name: "value", type: "number", default: 0 },
      { name: "label", type: "string", default: "" },
    ],
    ports: [{ name: "out", max: null, side: "right" }],
  },
  StackFrame: {
    id: "StackFrame",
    label: "Stack Frame",
    color: "#ef4444",
    shape: "rounded",
    fields: [{ name: "value", type: "number", default: 0 }],
    ports: [{ name: "below", max: 1, side: "bottom" }],
  },
  TrieNode: {
    id: "TrieNode",
    label: "Trie Node",
    color: "#ec4899",
    shape: "circle",
    fields: [
      { name: "char", type: "string", default: "" },
      { name: "isEnd", type: "boolean", default: false },
    ],
    ports: [{ name: "child", max: null, side: "bottom" }],
  },
  KeyValNode: {
    id: "KeyValNode",
    label: "Key-Value",
    color: "#14b8a6",
    shape: "rounded",
    fields: [
      { name: "key", type: "string", default: "" },
      { name: "value", type: "number", default: 0 },
    ],
    ports: [{ name: "next", max: 1, side: "right" }],
  },
};
