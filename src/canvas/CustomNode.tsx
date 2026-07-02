import { memo } from "react";
import { Handle, Position, type NodeProps, type Node } from "@xyflow/react";
import type { DsaNodeData, PortSide } from "../model/types";
import { useDocStore } from "../store/useDocStore";
import { useNodeVizState, useNodeValueOverride, useNodeBadge } from "../store/usePlaybackStore";

const SIDE_TO_POSITION: Record<PortSide, Position> = {
  top: Position.Top,
  right: Position.Right,
  bottom: Position.Bottom,
  left: Position.Left,
};

function shorten(value: unknown): string {
  const text = typeof value === "object" && value !== null ? JSON.stringify(value) : String(value);
  return text.length > 20 ? text.slice(0, 20) + "…" : text;
}

function CustomNode({ id, data, selected }: NodeProps<Node<DsaNodeData>>) {
  const nodeType = useDocStore((s) => s.nodeTypes[data.typeId]);
  const viz = useNodeVizState(id);
  const valueOverride = useNodeValueOverride(id);
  const badge = useNodeBadge(id);

  if (!nodeType) {
    return <div className="dsa-node dsa-node--missing">Unknown type: {data.typeId}</div>;
  }

  const isDiamond = nodeType.shape === "diamond";

  // Place the incoming (target) handle on the first side no source port occupies,
  // so it never overlaps an outgoing port (e.g. a doubly-linked list's `prev`).
  const usedSides = new Set(nodeType.ports.map((p) => p.side));
  const incomingSide =
    (["left", "top", "right", "bottom"] as PortSide[]).find((s) => !usedSides.has(s)) ?? "left";

  // Group source ports by side so multiple handles on the same edge spread out.
  const bySide: Record<PortSide, string[]> = { top: [], right: [], bottom: [], left: [] };
  for (const p of nodeType.ports) bySide[p.side].push(p.name);
  const offsetOf = (side: PortSide, name: string) => {
    const list = bySide[side];
    const i = list.indexOf(name);
    return `${((i + 1) * 100) / (list.length + 1)}%`;
  };

  return (
    <div
      className={`dsa-node dsa-node--${nodeType.shape}${
        selected ? " dsa-node--selected" : ""
      }${viz ? ` dsa-node--viz-${viz}` : ""}`}
      style={{ borderColor: nodeType.color }}
    >
      {badge !== undefined && <span className="dsa-node__badge">{badge}</span>}

      {/* Incoming connection point */}
      <Handle
        id="in"
        type="target"
        position={SIDE_TO_POSITION[incomingSide]}
        className="dsa-handle dsa-handle--in"
      />

      <div className={isDiamond ? "dsa-node__inner dsa-node__inner--diamond" : "dsa-node__inner"}>
        <div className="dsa-node__title" style={{ color: nodeType.color }}>
          {nodeType.label}
        </div>
        <div className="dsa-node__fields">
          {nodeType.fields.map((f) => (
            <div key={f.name} className="dsa-node__field">
              <span className="dsa-node__field-name">{f.name}</span>
              <span className="dsa-node__field-value">
                {f.name === "value" && valueOverride !== undefined
                  ? valueOverride
                  : shorten(data.values[f.name])}
              </span>
            </div>
          ))}
          {nodeType.fields.length === 0 && <div className="dsa-node__field muted">no fields</div>}
        </div>
      </div>

      {/* Outgoing ports */}
      {nodeType.ports.map((port) => {
        const pos = SIDE_TO_POSITION[port.side];
        const offset = offsetOf(port.side, port.name);
        const style =
          port.side === "top" || port.side === "bottom"
            ? { left: offset }
            : { top: offset };
        return (
          <Handle
            key={port.name}
            id={port.name}
            type="source"
            position={pos}
            style={style}
            className="dsa-handle dsa-handle--out"
          >
            <span className="dsa-handle__label">{port.name}</span>
          </Handle>
        );
      })}
    </div>
  );
}

export default memo(CustomNode);
