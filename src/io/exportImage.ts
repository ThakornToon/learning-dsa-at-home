import { toPng, toSvg } from "html-to-image";
import { getNodesBounds, getViewportForBounds, type Node } from "@xyflow/react";

const IMG_WIDTH = 1200;
const IMG_HEIGHT = 800;

function framedStyle(nodes: Node[]) {
  const bounds = getNodesBounds(nodes);
  const vp = getViewportForBounds(bounds, IMG_WIDTH, IMG_HEIGHT, 0.2, 2, 0.1);
  return {
    width: `${IMG_WIDTH}px`,
    height: `${IMG_HEIGHT}px`,
    transform: `translate(${vp.x}px, ${vp.y}px) scale(${vp.zoom})`,
  };
}

function download(href: string, filename: string) {
  const a = document.createElement("a");
  a.href = href;
  a.download = filename;
  a.click();
}

/** Export the current diagram to a PNG, framed to fit all nodes. */
export async function exportPng(nodes: Node[], filename = "diagram.png") {
  const viewportEl = document.querySelector<HTMLElement>(".react-flow__viewport");
  if (!viewportEl || nodes.length === 0) return;
  const dataUrl = await toPng(viewportEl, {
    backgroundColor: "#ffffff",
    width: IMG_WIDTH,
    height: IMG_HEIGHT,
    style: framedStyle(nodes),
  });
  download(dataUrl, filename);
}

/** Export the current diagram to a crisp, scalable SVG. */
export async function exportSvg(nodes: Node[], filename = "diagram.svg") {
  const viewportEl = document.querySelector<HTMLElement>(".react-flow__viewport");
  if (!viewportEl || nodes.length === 0) return;
  const dataUrl = await toSvg(viewportEl, {
    backgroundColor: "#ffffff",
    width: IMG_WIDTH,
    height: IMG_HEIGHT,
    style: framedStyle(nodes),
  });
  download(dataUrl, filename);
}
