import { create } from "zustand";
import { getNodesBounds } from "@xyflow/react";
import { ALGORITHMS, STRUCT_NODE_W, STRUCT_NODE_H, type AlgoStep, type NodeVizState } from "../algorithms";
import type { DsaDocument } from "../model/types";
import { recordGif, type Rect } from "../io/exportGif";
import { useDocStore } from "./useDocStore";

/** A goal-based algorithm waiting for the user to click a second (goal) node. */
export interface PendingGoal {
  algoId: string;
  startId: string;
}

interface PlaybackState {
  algoId: string | null;
  algoLabel: string | null;
  steps: AlgoStep[] | null;
  current: number;
  playing: boolean;
  loop: boolean;
  speed: number; // ms per step
  pending: PendingGoal | null; // goal-picking in progress (e.g. A*)
  recording: string | null; // GIF export progress message (null = not recording)
  gifRegionMode: boolean; // user is dragging a capture area for the GIF

  setPending: (p: PendingGoal | null) => void;
  start: (algoId: string, algoLabel: string, steps: AlgoStep[]) => void;
  /**
   * Resolve inputs and start `algoId` on the current document (optionally loading
   * `docToLoad` first) — the one place that handles start-node picking and the
   * goal-click flow. Returns false when there is no node to start from.
   */
  runAlgorithm: (algoId: string, docToLoad?: DsaDocument) => boolean;
  stop: () => void;
  play: () => void;
  pause: () => void;
  toggleLoop: () => void;
  next: () => void;
  prev: () => void;
  seek: (i: number) => void;
  setSpeed: (ms: number) => void;
  setGifRegionMode: (on: boolean) => void;
  record: (regionBounds?: Rect) => Promise<void>;
}

export const usePlaybackStore = create<PlaybackState>((set, get) => ({
  algoId: null,
  algoLabel: null,
  steps: null,
  current: 0,
  playing: false,
  loop: false,
  speed: 700,
  pending: null,
  recording: null,
  gifRegionMode: false,

  setPending: (p) => set({ pending: p }),
  start: (algoId, algoLabel, steps) => set({ algoId, algoLabel, steps, current: 0, playing: false, pending: null }),
  runAlgorithm: (algoId, docToLoad) => {
    const algo = ALGORITHMS.find((a) => a.id === algoId);
    if (!algo) return false;
    if (docToLoad) useDocStore.getState().loadDocument(docToLoad);
    const st = useDocStore.getState();
    const startId = st.selectedNodeId ?? st.nodes[0]?.id;
    if (!startId) return false;
    if (algo.needsGoal) {
      set({ pending: { algoId, startId } });
      return true;
    }
    get().start(algo.id, algo.label, algo.run(st.nodes, st.edges, startId));
    return true;
  },
  stop: () => set({ algoId: null, algoLabel: null, steps: null, current: 0, playing: false, gifRegionMode: false }),
  play: () => {
    const s = get();
    if (!s.steps) return;
    // Restart from the beginning if we're already at the end.
    set({ playing: true, current: s.current >= s.steps.length - 1 ? 0 : s.current });
  },
  pause: () => set({ playing: false }),
  toggleLoop: () => set((s) => ({ loop: !s.loop })),
  next: () =>
    set((s) => (s.steps ? { current: Math.min(s.current + 1, s.steps.length - 1) } : {})),
  prev: () => set((s) => ({ current: Math.max(s.current - 1, 0) })),
  seek: (i) =>
    set((s) => (s.steps ? { current: Math.max(0, Math.min(i, s.steps.length - 1)) } : {})),
  setSpeed: (ms) => set({ speed: ms }),
  setGifRegionMode: (on) => set({ gifRegionMode: on }),
  record: async (regionBounds) => {
    const s = get();
    if (!s.steps) return;
    set({ playing: false, gifRegionMode: false });
    // Frame the actual animated content: structural steps carry their own graph
    // (which can grow), so union those node rects across every step; otherwise
    // frame the document's nodes as before.
    const withGraph = s.steps.filter((st) => st.graph);
    let bounds: Rect;
    if (withGraph.length > 0) {
      let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
      for (const st of withGraph) {
        for (const n of st.graph!.nodes) {
          x1 = Math.min(x1, n.x);
          y1 = Math.min(y1, n.y);
          x2 = Math.max(x2, n.x + STRUCT_NODE_W);
          y2 = Math.max(y2, n.y + STRUCT_NODE_H);
        }
      }
      bounds = { x: x1, y: y1, width: x2 - x1, height: y2 - y1 };
    } else {
      const b = getNodesBounds(useDocStore.getState().nodes);
      bounds = { x: b.x, y: b.y, width: b.width, height: b.height };
    }
    await recordGif(bounds, s.steps.length, s.speed, s.seek, (msg) => set({ recording: msg }), regionBounds);
  },
}));

/** The viz state for one node at the current step (undefined when not animating). */
export function useNodeVizState(id: string): NodeVizState | undefined {
  return usePlaybackStore((s) => (s.steps ? s.steps[s.current]?.states[id] : undefined));
}

/** A display-value override for one node (used by sorting animations). */
export function useNodeValueOverride(id: string): string | undefined {
  return usePlaybackStore((s) => (s.steps ? s.steps[s.current]?.valueOverrides?.[id] : undefined));
}

/** A corner badge for one node (e.g. Dijkstra distance). */
export function useNodeBadge(id: string): string | undefined {
  return usePlaybackStore((s) => (s.steps ? s.steps[s.current]?.badges?.[id] : undefined));
}
