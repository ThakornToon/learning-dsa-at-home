import { toCanvas } from "html-to-image";
import { getViewportForBounds } from "@xyflow/react";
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
 * `contentBounds` (flow coords) is the rectangle the caller wants framed (all doc
 * nodes, or the union of a structural animation's graphs). Pass `regionBounds` to
 * capture just a user-drawn area. When a DP table is on screen (`.dptable`), each
 * frame gets the table composited below the canvas so the GIF tells the whole story.
 */
export async function recordGif(
  contentBounds: Rect,
  stepCount: number,
  frameDelay: number,
  seek: (i: number) => void,
  onProgress: (msg: string | null) => void,
  regionBounds?: Rect,
) {
  const viewportEl = document.querySelector<HTMLElement>(".react-flow__viewport");
  if (!viewportEl || stepCount === 0 || contentBounds.width <= 0 || contentBounds.height <= 0) return;

  // We always capture a frame that contains every node (so nothing lands at a
  // negative offset, which makes html-to-image mis-normalise and blank the image).
  // For a region export we then crop that frame down to the drawn rectangle.
  const captureBounds = regionBounds ? unionRect(contentBounds, regionBounds) : contentBounds;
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

  // A DP-table animation shows its real content in the `.dptable` panel, so give the
  // GIF extra height and composite the table below the canvas in every frame.
  // (Table dimensions are constant across steps, so measure once at step 0.)
  seek(0);
  await settle();
  const tableEl = document.querySelector<HTMLElement>(".dptable");
  const GAP = 12;
  const tableScale = tableEl ? Math.min(1, W / (tableEl.offsetWidth * pixelRatio)) : 1;
  const tableH = tableEl ? Math.round(tableEl.offsetHeight * pixelRatio * tableScale) : 0;
  const outH = H + (tableEl ? GAP + tableH : 0);

  const gif = new GIF({ workers: 2, quality: 10, width: W, height: outH, workerScript: gifWorkerUrl });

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
    let frame = crop ? cropCanvas(full, crop) : full;
    const dp = document.querySelector<HTMLElement>(".dptable");
    if (tableEl && dp) {
      const tableCanvas = await toCanvas(dp, { backgroundColor: "#ffffff", pixelRatio });
      const out = document.createElement("canvas");
      out.width = W;
      out.height = outH;
      const ctx = out.getContext("2d")!;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, W, outH);
      ctx.drawImage(frame, 0, 0);
      const dw = tableCanvas.width * tableScale;
      const dh = tableCanvas.height * tableScale;
      ctx.drawImage(tableCanvas, (W - dw) / 2, H + GAP, dw, dh);
      frame = out;
    }
    gif.addFrame(frame, { delay: frameDelay, copy: true });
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
