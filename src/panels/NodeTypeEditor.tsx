import { useMemo, useState } from "react";
import type { FieldDef, FieldType, NodeShape, PortDef, PortSide } from "../model/types";
import { useDocStore } from "../store/useDocStore";

const FIELD_TYPES: FieldType[] = [
  "number",
  "string",
  "boolean",
  "color",
  "enum",
  "object",
  "array",
];
type PrimitiveType = Exclude<FieldType, "object" | "array">;
const ARRAY_ITEM_TYPES: PrimitiveType[] = ["number", "string", "boolean", "color"];
const SHAPES: NodeShape[] = ["rounded", "square", "circle", "diamond"];
const SIDES: PortSide[] = ["top", "right", "bottom", "left"];
const MAX_DEPTH = 3;

interface DraftField {
  name: string;
  type: FieldType;
  options: string; // enum, comma separated
  itemType: PrimitiveType; // array
  children: DraftField[]; // object
}
interface DraftPort {
  name: string;
  max: string; // "" = unlimited
  side: PortSide;
}

const newField = (): DraftField => ({
  name: "",
  type: "string",
  options: "",
  itemType: "string",
  children: [],
});

function toEnumOptions(csv: string): string[] {
  return csv.split(",").map((o) => o.trim()).filter(Boolean);
}

function draftToField(f: DraftField): FieldDef {
  const def: FieldDef = { name: f.name.trim(), type: f.type };
  if (f.type === "enum") def.options = toEnumOptions(f.options);
  if (f.type === "array") def.itemType = f.itemType;
  if (f.type === "object") def.fields = f.children.filter((c) => c.name.trim()).map(draftToField);
  return def;
}

function fieldToDraft(fd: FieldDef): DraftField {
  return {
    name: fd.name,
    type: fd.type,
    options: (fd.options ?? []).join(", "),
    itemType: (fd.itemType as PrimitiveType) ?? "string",
    children: (fd.fields ?? []).map(fieldToDraft),
  };
}

/** Recursive editor for a list of fields; object fields render nested lists. */
function FieldListEditor({
  fields,
  onChange,
  depth,
}: {
  fields: DraftField[];
  onChange: (next: DraftField[]) => void;
  depth: number;
}) {
  const update = (i: number, patch: Partial<DraftField>) =>
    onChange(fields.map((f, idx) => (idx === i ? { ...f, ...patch } : f)));
  const remove = (i: number) => onChange(fields.filter((_, idx) => idx !== i));

  return (
    <>
      {fields.map((f, i) => (
        <div className="editor-field" key={i}>
          <div className="editor-row">
            <input
              className="input"
              placeholder="name"
              value={f.name}
              onChange={(e) => update(i, { name: e.target.value })}
            />
            <select
              className="input"
              value={f.type}
              onChange={(e) => update(i, { type: e.target.value as FieldType })}
            >
              {FIELD_TYPES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
            {f.type === "enum" && (
              <input
                className="input"
                placeholder="opt1, opt2"
                value={f.options}
                onChange={(e) => update(i, { options: e.target.value })}
              />
            )}
            {f.type === "array" && (
              <select
                className="input"
                value={f.itemType}
                onChange={(e) => update(i, { itemType: e.target.value as PrimitiveType })}
              >
                {ARRAY_ITEM_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            )}
            <button className="btn btn--icon" title="Remove field" onClick={() => remove(i)}>×</button>
          </div>

          {f.type === "object" && (
            <div className="editor-subfields">
              <div className="editor-subfields__label">
                {f.name.trim() ? `${f.name.trim()} fields` : "object fields"}
              </div>
              {depth + 1 >= MAX_DEPTH ? (
                <p className="muted inspector__hint-sm">Max nesting depth reached.</p>
              ) : (
                <>
                  <FieldListEditor
                    fields={f.children}
                    onChange={(c) => update(i, { children: c })}
                    depth={depth + 1}
                  />
                  <button
                    className="btn btn--small"
                    onClick={() => update(i, { children: [...f.children, newField()] })}
                  >
                    + Add sub-field
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      ))}
    </>
  );
}

export default function NodeTypeEditor({
  editId,
  onClose,
}: {
  editId?: string;
  onClose: () => void;
}) {
  const addNodeType = useDocStore((s) => s.addNodeType);
  const updateNodeType = useDocStore((s) => s.updateNodeType);
  const existing = useDocStore((s) => s.nodeTypes);
  const editing = editId ? existing[editId] : undefined;

  const [label, setLabel] = useState(editing?.label ?? "");
  const [color, setColor] = useState(editing?.color ?? "#4f7cff");
  const [shape, setShape] = useState<NodeShape>(editing?.shape ?? "rounded");
  const [fields, setFields] = useState<DraftField[]>(() =>
    editing ? editing.fields.map(fieldToDraft) : [{ ...newField(), name: "value", type: "number" }],
  );
  const [ports, setPorts] = useState<DraftPort[]>(() =>
    editing
      ? editing.ports.map((p) => ({ name: p.name, max: p.max === null ? "" : String(p.max), side: p.side }))
      : [{ name: "next", max: "1", side: "right" }],
  );
  const [error, setError] = useState<string | null>(null);
  const isEdit = useMemo(() => Boolean(editing), [editing]);

  const updatePort = (i: number, patch: Partial<DraftPort>) =>
    setPorts((ps) => ps.map((p, idx) => (idx === i ? { ...p, ...patch } : p)));

  const save = () => {
    const id = isEdit ? editing!.id : label.trim().replace(/\s+/g, "");
    if (!label.trim()) return setError("Please enter a label.");
    if (!isEdit && existing[id]) return setError(`A node type named "${id}" already exists.`);

    const fieldDefs = fields.filter((f) => f.name.trim()).map(draftToField);
    const portDefs: PortDef[] = ports
      .filter((p) => p.name.trim())
      .map((p) => ({
        name: p.name.trim(),
        max: p.max.trim() === "" ? null : Math.max(1, Number(p.max)),
        side: p.side,
      }));

    const def = { id, label: label.trim(), color, shape, fields: fieldDefs, ports: portDefs };
    if (isEdit) updateNodeType(def);
    else addNodeType(def);
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h2 className="modal__title">{isEdit ? `Edit node type — ${editing!.id}` : "New node type"}</h2>

        <div className="modal__grid">
          <label className="field-row__label">Label</label>
          <input className="input" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="e.g. TreeNode" />

          <label className="field-row__label">Color</label>
          <input type="color" value={color} onChange={(e) => setColor(e.target.value)} />

          <label className="field-row__label">Shape</label>
          <select className="input" value={shape} onChange={(e) => setShape(e.target.value as NodeShape)}>
            {SHAPES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>

        <h3 className="inspector__section">Fields</h3>
        <FieldListEditor fields={fields} onChange={setFields} depth={0} />
        <button className="btn btn--small" onClick={() => setFields((fs) => [...fs, newField()])}>
          + Add field
        </button>

        <h3 className="inspector__section">Ports</h3>
        {ports.map((p, i) => (
          <div className="editor-row" key={i}>
            <input className="input" placeholder="name" value={p.name} onChange={(e) => updatePort(i, { name: e.target.value })} />
            <input className="input" placeholder="max (blank=∞)" value={p.max} onChange={(e) => updatePort(i, { max: e.target.value })} />
            <select className="input" value={p.side} onChange={(e) => updatePort(i, { side: e.target.value as PortSide })}>
              {SIDES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <button className="btn btn--icon" title="Remove port" onClick={() => setPorts((ps) => ps.filter((_, idx) => idx !== i))}>×</button>
          </div>
        ))}
        <button className="btn btn--small" onClick={() => setPorts((ps) => [...ps, { name: "", max: "1", side: "right" }])}>
          + Add port
        </button>

        {error && <p className="modal__error">{error}</p>}

        <div className="modal__actions">
          <button className="btn" onClick={onClose}>Cancel</button>
          <button className="btn btn--primary" onClick={save}>{isEdit ? "Save" : "Create"}</button>
        </div>
      </div>
    </div>
  );
}
