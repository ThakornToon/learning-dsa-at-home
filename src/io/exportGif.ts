import { toCanvas } from "html-to-image";
import { getNodesBounds, getViewportForBounds, type Node } from "@xyflow/react";
import GIF from "gif.js";
import gifWorkerUrl from "gif.js/dist/gif.worker.js?url";

// Longest side of the output GIF, in pixels; the other side follows the framing aspect.
const MAX_W = 900;
const MAX_H = 620;

/** A rectangle in flow coordinates (e.g. a user-drawn capture region). */
export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

// Let React commit the DOM after seek(i). setTimeout (unlike requestAnimationFrame)
// still fires when the tab is backgrounded, and html-to-image serialises the DOM
// directly, so it doesn't need an actual paint.
const settle = () => new Promise<void>((resolve) => setTimeout(resolve, 40));

/** Smallest rectangle covering both inputs. */
function unionRect(a: Rect, b: Rect): Rect {
  const x = Math.min(a.x, b.x);
  const y = Math.min(a.y, b.y);
  return {
    x,
    y,
    width: Math.max(a.x + a.width, b.x + b.width) - x,
    height: Math.max(a.y + a.height, b.y + b.height) - y,
  };
}

/** Copy a pixel sub-rectangle of `src` into a new canvas. */
function cropCanvas(src: HTMLCanvasElement, r: { x: number; y: number; w: number; h: number }) {
  const out = document.createElement("canvas");
  out.width = Math.max(1, Math.round(r.w));
  out.height = Math.max(1, Math.round(r.h));
  const ctx = out.getContext("2d")!;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, out.width, out.height);
  ctx.drawImage(src, r.x, r.y, r.w, r.h, 0, 0, out.width, out.height);
  return out;
}

/**
 * Record the whole animation to a GIF: seek to each step, capture the framed
 * viewport, and encode. `seek` drives the playback store; `onProgress` reports status.
 * Pass `regionBounds` (flow coords) to capture just a user-drawn area; otherwise the
 * frame is fit to all nodes.
 */
export async function recordGif(
  nodes: Node[],
  stepCount: number,
  frameDelay: number,
  seek: (i: number) => void,
  onProgress: (msg: string | null) => void,
  regionBounds?: Rect,
) {
  const viewportEl = document.querySelector<HTMLElement>(".react-flow__viewport");
  if (!viewportEl || nodes.length === 0 || stepCount === 0) return;

  // We always capture a frame that contains every node (so nothing lands at a
  // negative offset, which makes html-to-image mis-normalise and blank the image).
  // For a region export we then crop that frame down to the drawn rectangle.
  const nodeBounds = getNodesBounds(nodes);
  const captureBounds = regionBounds ? unionRect(nodeBounds, regionBounds) : nodeBounds;
  const padding = regionBounds ? 0 : 0.12;

  // Size the capture to its aspect ratio, capped at MAX_W × MAX_H.
  const aspect = captureBounds.width / captureBounds.height;
  const [CW, CH] =
    aspect > MAX_W / MAX_H
      ? [MAX_W, Math.round(MAX_W / aspect)]
      : [Math.round(MAX_H * aspect), MAX_H];

  // One fixed framing for every frame, so the diagram doesn't jump around.
  const vp = getViewportForBounds(captureBounds, CW, CH, 0.2, 4, padding);
  const transform = `translate(${vp.x}px, ${vp.y}px) scale(${vp.zoom})`;

  // Where the drawn region lands inside the (device-pixel) captured canvas.
  const pixelRatio = 2;
  const crop = regionBounds
    ? {
        x: (regionBounds.x * vp.zoom + vp.x) * pixelRatio,
        y: (regionBounds.y * vp.zoom + vp.y) * pixelRatio,
        w: regionBounds.width * vp.zoom * pixelRatio,
        h: regionBounds.height * vp.zoom * pixelRatio,
      }
    : null;

  const [W, H] = crop ? [Math.round(crop.w), Math.round(crop.h)] : [CW * pixelRatio, CH * pixelRatio];
  const gif = new GIF({ workers: 2, quality: 10, width: W, height: H, workerScript: gifWorkerUrl });

  for (let i = 0; i < stepCount; i++) {
    seek(i);
    await settle();
    const full = await toCanvas(viewportEl, {
      backgroundColor: "#ffffff",
      width: CW,
      height: CH,
      pixelRatio,
      style: { width: `${CW}px`, height: `${CH}px`, transform },
    });
    gif.addFrame(crop ? cropCanvas(full, crop) : full, { delay: frameDelay, copy: true });
    onProgress(`Recording frame ${i + 1}/${stepCount}`);
  }

  await new Promise<void>((resolve) => {
    gif.on("progress", (p) => onProgress(`Encoding ${Math.round(p * 100)}%`));
    gif.on("finished", (blob) => {
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "animation.gif";
      a.click();
      URL.revokeObjectURL(url);
      onProgress(null);
      resolve();
    });
    gif.render();
  });
}
