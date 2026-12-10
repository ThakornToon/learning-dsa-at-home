import { useRef, useState, type DragEvent } from "react";
import { useDocStore } from "../store/useDocStore";
import { usePlaybackStore } from "../store/usePlaybackStore";
import type { DsaDocument } from "../model/types";
import NodeTypeEditor from "./NodeTypeEditor";

export const PALETTE_MIME = "application/dsa-type";

type EditorState = { editId?: string } | null;

function randomArrayDoc(): DsaDocument {
  const count = 6;
  const vals = Array.from({ length: count }, () => Math.floor(Math.random() * 19) + 1);
  return {
    version: 1,
    nodeTypes: {},
    nodes: vals.map((v, i) => ({
      id: `n_${i + 1}`,
      type: "ArrayCell",
      position: { x: 40 + i * 150, y: 160 },
      data: { values: { value: v, index: i } },
    })),
    edges: [],
  };
}

function sampleBstDoc(): DsaDocument {
  return {
    version: 1,
    nodeTypes: {},
    nodes: [
      { id: "n_1", type: "TreeNode", position: { x: 320, y: 40 }, data: { values: { value: 15, label: "root" } } },
      { id: "n_2", type: "TreeNode", position: { x: 160, y: 180 }, data: { values: { value: 8, label: "" } } },
      { id: "n_3", type: "TreeNode", position: { x: 480, y: 180 }, data: { values: { value: 24, label: "" } } },
      { id: "n_4", type: "TreeNode", position: { x: 80, y: 320 }, data: { values: { value: 4, label: "" } } },
      { id: "n_5", type: "TreeNode", position: { x: 240, y: 320 }, data: { values: { value: 12, label: "" } } },
      { id: "n_6", type: "TreeNode", position: { x: 400, y: 320 }, data: { values: { value: 19, label: "" } } },
      { id: "n_7", type: "TreeNode", position: { x: 560, y: 320 }, data: { values: { value: 30, label: "" } } },
    ],
    edges: [
      { id: "e_1", source: "n_1", sourceHandle: "left", target: "n_2", targetHandle: "in" },
      { id: "e_2", source: "n_1", sourceHandle: "right", target: "n_3", targetHandle: "in" },
      { id: "e_3", source: "n_2", sourceHandle: "left", target: "n_4", targetHandle: "in" },
      { id: "e_4", source: "n_2", sourceHandle: "right", target: "n_5", targetHandle: "in" },
      { id: "e_5", source: "n_3", sourceHandle: "left", target: "n_6", targetHandle: "in" },
      { id: "e_6", source: "n_3", sourceHandle: "right", target: "n_7", targetHandle: "in" },
    ],
  };
}

function randomGraphDoc(): DsaDocument {
  const randW = () => String(Math.floor(Math.random() * 9) + 1);
  return {
    version: 1,
    nodeTypes: {},
    nodes: [
      { id: "g_1", type: "GraphVertex", position: { x: 80, y: 180 }, data: { values: { value: 0, label: "A" } } },
      { id: "g_2", type: "GraphVertex", position: { x: 280, y: 60 }, data: { values: { value: 1, label: "B" } } },
      { id: "g_3", type: "GraphVertex", position: { x: 280, y: 300 }, data: { values: { value: 2, label: "C" } } },
      { id: "g_4", type: "GraphVertex", position: { x: 500, y: 60 }, data: { values: { value: 3, label: "D" } } },
      { id: "g_5", type: "GraphVertex", position: { x: 500, y: 300 }, data: { values: { value: 4, label: "E" } } },
    ],
    edges: [
      { id: "ge_1", source: "g_1", sourceHandle: "out", target: "g_2", targetHandle: "in", label: randW(), directed: false },
      { id: "ge_2", source: "g_1", sourceHandle: "out", target: "g_3", targetHandle: "in", label: randW(), directed: false },
      { id: "ge_3", source: "g_2", sourceHandle: "out", target: "g_3", targetHandle: "in", label: randW(), directed: false },
      { id: "ge_4", source: "g_2", sourceHandle: "out", target: "g_4", targetHandle: "in", label: randW(), directed: false },
      { id: "ge_5", source: "g_3", sourceHandle: "out", target: "g_5", targetHandle: "in", label: randW(), directed: false },
      { id: "ge_6", source: "g_4", sourceHandle: "out", target: "g_5", targetHandle: "in", label: randW(), directed: false },
    ],
  };
}

export default function Palette() {
  const nodeTypes = useDocStore((s) => s.nodeTypes);
  const addNodeAt = useDocStore((s) => s.addNodeAt);
  const removeNodeType = useDocStore((s) => s.removeNodeType);
  const loadDocument = useDocStore((s) => s.loadDocument);
  const [editor, setEditor] = useState<EditorState>(null);
  const clickOffset = useRef(0);

  const onDragStart = (event: DragEvent, typeId: string) => {
    event.dataTransfer.setData(PALETTE_MIME, typeId);
    event.dataTransfer.effectAllowed = "move";
  };

  const onQuickAdd = (typeId: string) => {
    usePlaybackStore.getState().stop();
    const step = (clickOffset.current++ % 6) * 32;
    addNodeAt(typeId, { x: 180 + step, y: 120 + step });
  };

  const onEdit = (event: React.MouseEvent, typeId: string) => {
    event.stopPropagation();
    setEditor({ editId: typeId });
  };

  const onDelete = (event: React.MouseEvent, typeId: string) => {
    event.stopPropagation();
    if (window.confirm(`Delete node type "${typeId}"?`)) removeNodeType(typeId);
  };

  const loadPreset = (doc: DsaDocument) => {
    usePlaybackStore.getState().stop();
    loadDocument(doc);
  };

  return (
    <aside className="panel palette">
      <h2 className="panel__title">Node Palette</h2>
      <p className="panel__hint">Drag or click to add a node</p>

      <div className="palette__list">
        {Object.values(nodeTypes).map((t) => (
          <div
            key={t.id}
            className="palette__item"
            draggable
            onDragStart={(e) => onDragStart(e, t.id)}
            onClick={() => onQuickAdd(t.id)}
            style={{ borderLeftColor: t.color }}
            title={`Click or drag to add ${t.label}`}
          >
            <span className="palette__swatch" style={{ background: t.color }} />
            <span className="palette__label">{t.label}</span>
            <button className="palette__act" title={`Edit "${t.label}"`} onClick={(e) => onEdit(e, t.id)}>
              ✎
            </button>
            <button className="palette__act palette__delete" title={`Delete "${t.label}"`} onClick={(e) => onDelete(e, t.id)}>
              ×
            </button>
          </div>
        ))}
      </div>

      <button className="btn btn--primary palette__new" onClick={() => setEditor({})}>
        + New Node Type
      </button>

      <div className="palette__quick">
        <h3 className="inspector__section">Quick Generators</h3>
        <div className="palette__quick-list">
          <button className="btn btn--small" onClick={() => loadPreset(randomArrayDoc())}>
            🎲 Random Array (6)
          </button>
          <button className="btn btn--small" onClick={() => loadPreset(sampleBstDoc())}>
            🌳 Balanced BST (7)
          </button>
          <button className="btn btn--small" onClick={() => loadPreset(randomGraphDoc())}>
            🕸 Random Weighted Graph
          </button>
        </div>
      </div>

      {editor && <NodeTypeEditor editId={editor.editId} onClose={() => setEditor(null)} />}
    </aside>
  );
}
