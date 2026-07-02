import { useState, type DragEvent } from "react";
import { useDocStore } from "../store/useDocStore";
import NodeTypeEditor from "./NodeTypeEditor";

export const PALETTE_MIME = "application/dsa-type";

type EditorState = { editId?: string } | null;

export default function Palette() {
  const nodeTypes = useDocStore((s) => s.nodeTypes);
  const removeNodeType = useDocStore((s) => s.removeNodeType);
  const [editor, setEditor] = useState<EditorState>(null);

  const onDragStart = (event: DragEvent, typeId: string) => {
    event.dataTransfer.setData(PALETTE_MIME, typeId);
    event.dataTransfer.effectAllowed = "move";
  };

  const onEdit = (event: React.MouseEvent, typeId: string) => {
    event.stopPropagation();
    setEditor({ editId: typeId });
  };

  const onDelete = (event: React.MouseEvent, typeId: string) => {
    event.stopPropagation();
    if (window.confirm(`Delete node type "${typeId}"?`)) removeNodeType(typeId);
  };

  return (
    <aside className="panel palette">
      <h2 className="panel__title">Node Palette</h2>
      <p className="panel__hint">Drag a node onto the canvas</p>

      <div className="palette__list">
        {Object.values(nodeTypes).map((t) => (
          <div
            key={t.id}
            className="palette__item"
            draggable
            onDragStart={(e) => onDragStart(e, t.id)}
            style={{ borderLeftColor: t.color }}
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

      {editor && <NodeTypeEditor editId={editor.editId} onClose={() => setEditor(null)} />}
    </aside>
  );
}
