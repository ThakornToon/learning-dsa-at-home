import { useEffect, useRef, useState } from "react";
import { useReactFlow } from "@xyflow/react";
import { usePlaybackStore } from "../store/usePlaybackStore";

interface Point {
  x: number;
  y: number;
}

/**
 * Full-canvas overlay shown while the user drags out a rectangle to capture as a GIF.
 * On release, the screen rectangle is converted to flow coordinates and handed to the
 * playback store's `record`, which frames the GIF to exactly that region.
 */
export default function GifRegionSelector() {
  const { screenToFlowPosition } = useReactFlow();
  const record = usePlaybackStore((s) => s.record);
  const setGifRegionMode = usePlaybackStore((s) => s.setGifRegionMode);
  const ref = useRef<HTMLDivElement>(null);
  const [start, setStart] = useState<Point | null>(null);
  const [now, setNow] = useState<Point | null>(null);

  // Esc cancels region selection.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setGifRegionMode(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setGifRegionMode]);

  const local = (e: React.PointerEvent): Point => {
    const r = ref.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const onPointerDown = (e: React.PointerEvent) => {
    ref.current?.setPointerCapture(e.pointerId);
    setStart(local(e));
    setNow(local(e));
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (start) setNow(local(e));
  };

  const onPointerUp = (e: React.PointerEvent) => {
    if (!start) return;
    const end = local(e);
    const r = ref.current!.getBoundingClientRect();
    // Convert both corners from client space to flow space (respects pan/zoom).
    const a = screenToFlowPosition({ x: r.left + start.x, y: r.top + start.y });
    const b = screenToFlowPosition({ x: r.left + end.x, y: r.top + end.y });
    const bounds = {
      x: Math.min(a.x, b.x),
      y: Math.min(a.y, b.y),
      width: Math.abs(a.x - b.x),
      height: Math.abs(a.y - b.y),
    };
    setStart(null);
    setNow(null);
    // Ignore an accidental click / tiny drag.
    if (bounds.width < 20 || bounds.height < 20) {
      setGifRegionMode(false);
      return;
    }
    record(bounds);
  };

  const box =
    start && now
      ? {
          left: Math.min(start.x, now.x),
          top: Math.min(start.y, now.y),
          width: Math.abs(start.x - now.x),
          height: Math.abs(start.y - now.y),
        }
      : null;

  return (
    <div
      ref={ref}
      className="gif-region"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
    >
      <div className="gif-region__hint">Drag to select the GIF area — Esc to cancel</div>
      {box && (
        <div
          className="gif-region__box"
          style={{ left: box.left, top: box.top, width: box.width, height: box.height }}
        />
      )}
    </div>
  );
}
