import { useCallback, useEffect, useMemo, useState, type DragEvent } from "react";
import {
  applyNodeChanges,
  Background,
  Controls,
  MiniMap,
  ReactFlow,
  useNodesInitialized,
  useReactFlow,
  type Edge,
  type EdgeMouseHandler,
  type Node,
  type NodeChange,
  type NodeMouseHandler,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import type { DsaNodeData } from "../model/types";
import { useDocStore, DSA_NODE_TYPE } from "../store/useDocStore";
import { usePlaybackStore } from "../store/usePlaybackStore";
import { ALGORITHMS } from "../algorithms";
import CustomNode from "./CustomNode";
import GifRegionSelector from "./GifRegionSelector";
import { PALETTE_MIME } from "../panels/Palette";
import WelcomeOverlay from "../panels/WelcomeOverlay";

// Defined once at module scope so React Flow keeps a stable reference (see RF error #002).
const nodeTypes = { [DSA_NODE_TYPE]: CustomNode };

// An explicit inline stroke (not just the stylesheet default) so edges survive
// html-to-image capture — otherwise PNG/SVG/GIF exports drop all un-animated edges.
const defaultEdgeOptions = { style: { stroke: "#b1b1b7", strokeWidth: 1.5 } };

export default function Canvas() {
  const nodes = useDocStore((s) => s.nodes);
  const edges = useDocStore((s) => s.edges);
  const onNodesChange = useDocStore((s) => s.onNodesChange);
  const onEdgesChange = useDocStore((s) => s.onEdgesChange);
  const onConnect = useDocStore((s) => s.onConnect);
  const isValidConnection = useDocStore((s) => s.isValidConnection);
  const addNodeAt = useDocStore((s) => s.addNodeAt);
  const setSelected = useDocStore((s) => s.setSelected);
  const setSelectedEdge = useDocStore((s) => s.setSelectedEdge);
  const beginInteraction = useDocStore((s) => s.beginInteraction);
  const fitSignal = useDocStore((s) => s.fitSignal);

  const step = usePlaybackStore((s) => (s.steps ? (s.steps[s.current] ?? null) : null));
  const gifRegionMode = usePlaybackStore((s) => s.gifRegionMode);

  const { screenToFlowPosition, fitView } = useReactFlow();
  const nodesInitialized = useNodesInitialized();

  // Structural animations (BST insert, rotations, Huffman tree) carry their own graph;
  // when present we render THAT instead of the document.
  const structural = step?.graph ?? null;

  // Structural nodes live in local state so React Flow's measurement (handle bounds,
  // needed to draw edges) persists across steps instead of being thrown away each render.
  const [animNodes, setAnimNodes] = useState<Node<DsaNodeData>[]>([]);
  useEffect(() => {
    if (!structural) return;
    setAnimNodes((prev) => {
      const prevById = new Map(prev.map((n) => [n.id, n]));
      return structural.nodes.map((n) => ({
        ...prevById.get(n.id), // keep measured/handleBounds for nodes that persist
        id: n.id,
        type: DSA_NODE_TYPE,
        position: { x: n.x, y: n.y },
        data: {
          typeId: n.typeId ?? "TreeNode",
          values: n.values ?? { value: n.value, label: n.label ?? "" },
        },
        draggable: false,
        selectable: false,
      }));
    });
  }, [structural]);
  const onAnimNodesChange = useCallback(
    (changes: NodeChange<Node<DsaNodeData>>[]) => setAnimNodes((nds) => applyNodeChanges(changes, nds)),
    [],
  );
  const displayNodes = structural ? animNodes : nodes;

  // Style edges for the current animation step: the traversed edge (amber) and
  // MST edge states (tree=green, candidate=amber, rejected=red/faded).
  const displayEdges = useMemo(() => {
    const base: Edge[] = structural
      ? structural.edges.map((e) => ({
          id: e.id,
          source: e.source,
          target: e.target,
          sourceHandle: e.sourceHandle ?? "left",
          targetHandle: "in",
          label: e.label,
        }))
      : edges;
    if (!step) return base;
    const active = step.activeEdgeId;
    const edgeStates = step.edgeStates;
    if (!active && !edgeStates) return base;
    return base.map((e) => {
      if (active === e.id) {
        return { ...e, animated: true, style: { ...e.style, stroke: "#f59e0b", strokeWidth: 3 } };
      }
      const st = edgeStates?.[e.id];
      if (st === "tree") return { ...e, style: { ...e.style, stroke: "#22c55e", strokeWidth: 4 } };
      if (st === "candidate") return { ...e, animated: true, style: { ...e.style, stroke: "#f59e0b", strokeWidth: 3 } };
      if (st === "rejected") return { ...e, style: { ...e.style, stroke: "#ef4444", strokeWidth: 1.5, opacity: 0.35 } };
      return e;
    });
  }, [edges, step, structural]);

  // Keep the whole structure in view as it grows / re-shapes (only when node count changes).
  const structCount = structural ? structural.nodes.length : -1;
  useEffect(() => {
    if (structCount >= 1 && nodesInitialized) {
      const raf = requestAnimationFrame(() => fitView({ padding: 0.2, duration: 250 }));
      return () => cancelAnimationFrame(raf);
    }
  }, [structCount, nodesInitialized, fitView]);

  // Re-frame whenever the document is replaced (load/new/undo) or a fit is
  // requested (e.g. entering presentation mode) — once nodes are measured.
  // rAF lets the browser settle node sizes/layout width before we compute bounds.
  useEffect(() => {
    if (fitSignal > 0 && nodesInitialized) {
      const raf = requestAnimationFrame(() => fitView({ padding: 0.15, duration: 300 }));
      return () => cancelAnimationFrame(raf);
    }
  }, [fitSignal, nodesInitialized, fitView]);

  const onDragOver = useCallback((event: DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
  }, []);

  const onDrop = useCallback(
    (event: DragEvent) => {
      event.preventDefault();
      const typeId = event.dataTransfer.getData(PALETTE_MIME);
      if (!typeId) return;
      const position = screenToFlowPosition({ x: event.clientX, y: event.clientY });
      addNodeAt(typeId, position);
    },
    [screenToFlowPosition, addNodeAt],
  );

  const onNodeClick: NodeMouseHandler = useCallback(
    (_, node) => {
      const pb = usePlaybackStore.getState();
      // A goal-based algorithm (e.g. A*) is waiting for the goal node to be clicked.
      if (pb.pending && pb.pending.startId !== node.id) {
        const algo = ALGORITHMS.find((a) => a.id === pb.pending!.algoId);
        if (algo) {
          const { nodes: ns, edges: es } = useDocStore.getState();
          pb.start(algo.id, algo.label, algo.run(ns, es, pb.pending.startId, node.id));
        }
        return;
      }
      setSelected(node.id);
    },
    [setSelected],
  );

  const onNodeDoubleClick: NodeMouseHandler = useCallback(
    (_, node) => {
      setSelected(node.id);
      requestAnimationFrame(() => {
        const input = document.querySelector<HTMLInputElement | HTMLSelectElement>(".inspector input, .inspector select");
        input?.focus();
        if (input instanceof HTMLInputElement && input.type !== "checkbox" && input.type !== "color") {
          input.select();
        }
      });
    },
    [setSelected],
  );

  const onEdgeClick: EdgeMouseHandler = useCallback(
    (_, edge) => setSelectedEdge(edge.id),
    [setSelectedEdge],
  );

  return (
    <div className="canvas" onDrop={onDrop} onDragOver={onDragOver}>
      <ReactFlow
        nodes={displayNodes}
        edges={displayEdges}
        nodeTypes={nodeTypes}
        onNodesChange={structural ? onAnimNodesChange : onNodesChange}
        onEdgesChange={structural ? undefined : onEdgesChange}
        onConnect={onConnect}
        isValidConnection={isValidConnection}
        nodesConnectable={!structural}
        onNodeClick={structural ? undefined : onNodeClick}
        onNodeDoubleClick={structural ? undefined : onNodeDoubleClick}
        onEdgeClick={structural ? undefined : onEdgeClick}
        onNodeDragStart={beginInteraction}
        onPaneClick={() => setSelected(null)}
        defaultEdgeOptions={defaultEdgeOptions}
        fitView
        proOptions={{ hideAttribution: true }}
      >
        <Background gap={16} />
        <Controls />
        <MiniMap pannable zoomable />
      </ReactFlow>
      {!step && nodes.length > 0 && (
        <div className="canvas-stats" aria-live="polite">
          {nodes.length} node{nodes.length === 1 ? "" : "s"} · {edges.length} edge{edges.length === 1 ? "" : "s"}
        </div>
      )}
      <WelcomeOverlay />
      {gifRegionMode && <GifRegionSelector />}
    </div>
  );
}
