import { create } from "zustand";
import {
  addEdge,
  applyEdgeChanges,
  applyNodeChanges,
  MarkerType,
  type Connection,
  type Edge,
  type EdgeChange,
  type Node,
  type NodeChange,
  type XYPosition,
} from "@xyflow/react";
import type { DsaDocument, DsaNodeData, NodeTypeDef } from "../model/types";
import { BUILTIN_NODE_TYPES } from "../model/builtinTypes";
import { initValues, reconcileValues } from "../model/defaults";
import { canConnect } from "../model/validate";
import { layoutedPositions, type LayoutDirection } from "../canvas/layout";

export const DSA_NODE_TYPE = "dsaNode";
const HISTORY_LIMIT = 100;

type RFNode = Node<DsaNodeData>;

interface Snapshot {
  nodes: RFNode[];
  edges: Edge[];
  nodeTypes: Record<string, NodeTypeDef>;
}

let idCounter = 1;
const nextId = (prefix: string) => `${prefix}_${idCounter++}`;

function markerEdge(edge: Edge): Edge {
  return { ...edge, markerEnd: { type: MarkerType.ArrowClosed } };
}

interface DocState {
  nodeTypes: Record<string, NodeTypeDef>;
  nodes: RFNode[];
  edges: Edge[];
  selectedNodeId: string | null;
  selectedEdgeId: string | null;
  lastError: string | null;
  fitSignal: number;

  // Undo/redo history (nodes/edges/nodeTypes only).
  past: Snapshot[];
  future: Snapshot[];
  _lastTag: string | null;
  _committedThisTick: boolean;

  onNodesChange: (changes: NodeChange<RFNode>[]) => void;
  onEdgesChange: (changes: EdgeChange[]) => void;
  onConnect: (conn: Connection) => void;
  isValidConnection: (conn: Connection | Edge) => boolean;
  beginInteraction: () => void;

  addNodeAt: (typeId: string, position: XYPosition) => void;
  duplicateSelected: () => void;
  setSelected: (id: string | null) => void;
  setSelectedEdge: (id: string | null) => void;
  updateEdgeLabel: (id: string, label: string) => void;
  setEdgeDirected: (id: string, directed: boolean) => void;
  reverseEdge: (id: string) => void;
  updateNodeValues: (id: string, values: Record<string, unknown>) => void;
  addNodeType: (def: NodeTypeDef) => void;
  updateNodeType: (def: NodeTypeDef) => void;
  removeNodeType: (id: string) => void;
  applyAutoLayout: (direction?: LayoutDirection) => void;

  undo: () => void;
  redo: () => void;
  requestFit: () => void;

  newDocument: () => void;
  loadDocument: (doc: DsaDocument) => void;
  getDocument: () => DsaDocument;
  clearError: () => void;
}

export const useDocStore = create<DocState>((set, get) => {
  /**
   * Record the current document state so it can be undone.
   * - `tag` coalesces consecutive same-tag calls across ticks (e.g. keystrokes).
   * - a per-tick guard collapses the several store writes of one gesture
   *   (deleting a node also removes its edges) into a single history entry.
   */
  const pushHistory = (tag?: string) => {
    const s = get();
    if (tag && tag === s._lastTag) return;
    if (s._committedThisTick) return;
    set({
      past: [...s.past, { nodes: s.nodes, edges: s.edges, nodeTypes: s.nodeTypes }].slice(
        -HISTORY_LIMIT,
      ),
      future: [],
      _lastTag: tag ?? null,
      _committedThisTick: true,
    });
    queueMicrotask(() => set({ _committedThisTick: false }));
  };

  return {
    nodeTypes: { ...BUILTIN_NODE_TYPES },
    nodes: [],
    edges: [],
    selectedNodeId: null,
    selectedEdgeId: null,
    lastError: null,
    fitSignal: 0,
    past: [],
    future: [],
    _lastTag: null,
    _committedThisTick: false,

    onNodesChange: (changes) => {
      if (changes.some((c) => c.type === "remove")) pushHistory();
      set((s) => {
        const nodes = applyNodeChanges(changes, s.nodes);
        const selectedNodeId =
          s.selectedNodeId && nodes.some((n) => n.id === s.selectedNodeId)
            ? s.selectedNodeId
            : null;
        return { nodes, selectedNodeId };
      });
    },

    onEdgesChange: (changes) => {
      if (changes.some((c) => c.type === "remove")) pushHistory();
      set((s) => {
        const edges = applyEdgeChanges(changes, s.edges);
        const selectedEdgeId =
          s.selectedEdgeId && edges.some((e) => e.id === s.selectedEdgeId)
            ? s.selectedEdgeId
            : null;
        return { edges, selectedEdgeId };
      });
    },

    onConnect: (conn) => {
      const { nodeTypes, nodes, edges } = get();
      const result = canConnect(nodeTypes, nodes, edges, conn);
      if (!result.ok) {
        set({ lastError: result.reason ?? "Invalid connection" });
        return;
      }
      pushHistory();
      set({
        edges: addEdge(markerEdge({ ...conn, id: nextId("e") } as Edge), get().edges),
        lastError: null,
      });
    },

    isValidConnection: (conn) => {
      const { nodeTypes, nodes, edges } = get();
      return canConnect(nodeTypes, nodes, edges, conn as Connection).ok;
    },

    // Called on drag start so a whole drag is a single undo step.
    beginInteraction: () => pushHistory(),

    addNodeAt: (typeId, position) => {
      const nodeType = get().nodeTypes[typeId];
      if (!nodeType) return;
      pushHistory();
      const node: RFNode = {
        id: nextId("n"),
        type: DSA_NODE_TYPE,
        position,
        data: { typeId, values: initValues(nodeType.fields) },
      };
      set((s) => ({ nodes: [...s.nodes, node], selectedNodeId: node.id }));
    },

    duplicateSelected: () => {
      const s = get();
      const original = s.nodes.find((n) => n.id === s.selectedNodeId);
      if (!original) return;
      pushHistory();
      const copy: RFNode = {
        id: nextId("n"),
        type: DSA_NODE_TYPE,
        position: { x: original.position.x + 40, y: original.position.y + 40 },
        data: {
          typeId: original.data.typeId,
          values: structuredClone(original.data.values),
        },
      };
      set((st) => ({ nodes: [...st.nodes, copy], selectedNodeId: copy.id }));
    },

    setSelected: (id) => set({ selectedNodeId: id, selectedEdgeId: null }),

    setSelectedEdge: (id) => set({ selectedEdgeId: id, selectedNodeId: null }),

    updateEdgeLabel: (id, label) => {
      pushHistory(`edgelabel:${id}`);
      set((s) => ({
        edges: s.edges.map((e) => (e.id === id ? { ...e, label: label || undefined } : e)),
      }));
    },

    setEdgeDirected: (id, directed) => {
      pushHistory();
      set((s) => ({
        edges: s.edges.map((e) =>
          e.id === id
            ? { ...e, markerEnd: directed ? { type: MarkerType.ArrowClosed } : undefined }
            : e,
        ),
      }));
    },

    reverseEdge: (id) => {
      pushHistory();
      set((s) => ({
        edges: s.edges.map((e) => {
          if (e.id !== id) return e;
          const newSrcNode = s.nodes.find((n) => n.id === e.target);
          const ports = newSrcNode ? s.nodeTypes[newSrcNode.data.typeId]?.ports ?? [] : [];
          const kept = ports.find((p) => p.name === e.sourceHandle)?.name;
          return {
            ...e,
            source: e.target,
            target: e.source,
            sourceHandle: kept ?? ports[0]?.name ?? null,
            targetHandle: "in",
          };
        }),
      }));
    },

    updateNodeValues: (id, values) => {
      pushHistory(`edit:${id}`);
      set((s) => ({
        nodes: s.nodes.map((n) =>
          n.id === id ? { ...n, data: { ...n.data, values } } : n,
        ),
      }));
    },

    addNodeType: (def) => {
      pushHistory();
      set((s) => ({ nodeTypes: { ...s.nodeTypes, [def.id]: def } }));
    },

    updateNodeType: (def) => {
      pushHistory();
      set((s) => {
        const portNames = new Set(def.ports.map((p) => p.name));
        const nodesOfType = new Set(
          s.nodes.filter((n) => n.data.typeId === def.id).map((n) => n.id),
        );
        return {
          nodeTypes: { ...s.nodeTypes, [def.id]: def },
          // Migrate existing nodes of this type to the new field shape.
          nodes: s.nodes.map((n) =>
            n.data.typeId === def.id
              ? { ...n, data: { ...n.data, values: reconcileValues(def.fields, n.data.values) } }
              : n,
          ),
          // Drop edges that left a port this edit removed (no longer reachable).
          edges: s.edges.filter(
            (e) => !(nodesOfType.has(e.source) && e.sourceHandle && !portNames.has(e.sourceHandle)),
          ),
        };
      });
    },

    removeNodeType: (id) => {
      const inUse = get().nodes.filter((n) => n.data.typeId === id).length;
      if (inUse > 0) {
        set({ lastError: `Cannot delete "${id}": still used by ${inUse} node(s) on the canvas.` });
        return;
      }
      pushHistory();
      set((s) => {
        const nodeTypes = { ...s.nodeTypes };
        delete nodeTypes[id];
        return { nodeTypes };
      });
    },

    applyAutoLayout: (direction = "TB") => {
      const s = get();
      if (s.nodes.length === 0) return;
      pushHistory();
      const positions = layoutedPositions(s.nodes, s.edges, direction);
      set((st) => ({
        nodes: st.nodes.map((n) => ({ ...n, position: positions.get(n.id) ?? n.position })),
        fitSignal: st.fitSignal + 1,
      }));
    },

    undo: () => {
      const s = get();
      if (s.past.length === 0) return;
      const previous = s.past[s.past.length - 1];
      const current: Snapshot = { nodes: s.nodes, edges: s.edges, nodeTypes: s.nodeTypes };
      set({
        ...previous,
        past: s.past.slice(0, -1),
        future: [current, ...s.future],
        selectedNodeId: null,
        selectedEdgeId: null,
        _lastTag: null,
        fitSignal: s.fitSignal + 1,
      });
    },

    redo: () => {
      const s = get();
      if (s.future.length === 0) return;
      const next = s.future[0];
      const current: Snapshot = { nodes: s.nodes, edges: s.edges, nodeTypes: s.nodeTypes };
      set({
        ...next,
        past: [...s.past, current],
        future: s.future.slice(1),
        selectedNodeId: null,
        selectedEdgeId: null,
        _lastTag: null,
        fitSignal: s.fitSignal + 1,
      });
    },

    newDocument: () =>
      set((s) => ({
        nodeTypes: { ...BUILTIN_NODE_TYPES },
        nodes: [],
        edges: [],
        selectedNodeId: null,
        selectedEdgeId: null,
        lastError: null,
        fitSignal: s.fitSignal + 1,
        past: [],
        future: [],
        _lastTag: null,
      })),

    loadDocument: (doc) => {
      const nodes: RFNode[] = doc.nodes.map((n) => ({
        id: n.id,
        type: DSA_NODE_TYPE,
        position: n.position,
        data: { typeId: n.type, values: n.data?.values ?? {} },
      }));
      const edges: Edge[] = doc.edges.map((e) => {
        const edge = {
          id: e.id,
          source: e.source,
          sourceHandle: e.sourceHandle ?? null,
          target: e.target,
          targetHandle: e.targetHandle ?? null,
          label: e.label,
        } as Edge;
        return e.directed === false ? edge : markerEdge(edge);
      });
      const maxNum = [...doc.nodes, ...doc.edges].reduce((max, item) => {
        const m = /_(\d+)$/.exec(item.id);
        return m ? Math.max(max, Number(m[1])) : max;
      }, 0);
      idCounter = Math.max(idCounter, maxNum + 1);

      set((s) => ({
        nodeTypes: { ...BUILTIN_NODE_TYPES, ...doc.nodeTypes },
        nodes,
        edges,
        selectedNodeId: null,
        selectedEdgeId: null,
        lastError: null,
        fitSignal: s.fitSignal + 1,
        past: [],
        future: [],
        _lastTag: null,
      }));
    },

    getDocument: () => {
      const { nodeTypes, nodes, edges } = get();
      return {
        version: 1,
        meta: { title: "Untitled", createdAt: new Date().toISOString() },
        nodeTypes,
        nodes: nodes.map((n) => ({
          id: n.id,
          type: n.data.typeId,
          position: n.position,
          data: { values: n.data.values },
        })),
        edges: edges.map((e) => ({
          id: e.id,
          source: e.source,
          sourceHandle: e.sourceHandle ?? null,
          target: e.target,
          targetHandle: e.targetHandle ?? null,
          label: typeof e.label === "string" ? e.label : undefined,
          directed: Boolean(e.markerEnd),
        })),
      };
    },

    requestFit: () => set((s) => ({ fitSignal: s.fitSignal + 1 })),

    clearError: () => set({ lastError: null }),
  };
});
