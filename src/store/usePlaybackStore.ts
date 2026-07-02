import { create } from "zustand";
import type { AlgoStep, NodeVizState } from "../algorithms";
import { recordGif, type Rect } from "../io/exportGif";
import { useDocStore } from "./useDocStore";

/** A goal-based algorithm waiting for the user to click a second (goal) node. */
export interface PendingGoal {
  algoId: string;
  startId: string;
}

interface PlaybackState {
  algoLabel: string | null;
  steps: AlgoStep[] | null;
  current: number;
  playing: boolean;
  speed: number; // ms per step
  pending: PendingGoal | null; // goal-picking in progress (e.g. A*)
  recording: string | null; // GIF export progress message (null = not recording)
  gifRegionMode: boolean; // user is dragging a capture area for the GIF

  setPending: (p: PendingGoal | null) => void;
  start: (algoLabel: string, steps: AlgoStep[]) => void;
  stop: () => void;
  play: () => void;
  pause: () => void;
  next: () => void;
  prev: () => void;
  seek: (i: number) => void;
  setSpeed: (ms: number) => void;
  setGifRegionMode: (on: boolean) => void;
  record: (regionBounds?: Rect) => Promise<void>;
}

export const usePlaybackStore = create<PlaybackState>((set, get) => ({
  algoLabel: null,
  steps: null,
  current: 0,
  playing: false,
  speed: 700,
  pending: null,
  recording: null,
  gifRegionMode: false,

  setPending: (p) => set({ pending: p }),
  start: (algoLabel, steps) => set({ algoLabel, steps, current: 0, playing: false, pending: null }),
  stop: () => set({ algoLabel: null, steps: null, current: 0, playing: false, gifRegionMode: false }),
  play: () => {
    const s = get();
    if (!s.steps) return;
    // Restart from the beginning if we're already at the end.
    set({ playing: true, current: s.current >= s.steps.length - 1 ? 0 : s.current });
  },
  pause: () => set({ playing: false }),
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
    await recordGif(
      useDocStore.getState().nodes,
      s.steps.length,
      s.speed,
      s.seek,
      (msg) => set({ recording: msg }),
      regionBounds,
    );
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
