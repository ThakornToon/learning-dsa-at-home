import { useDocStore } from "../store/useDocStore";
import FieldEditor from "./FieldEditor";
import EdgeInspector from "./EdgeInspector";

export default function Inspector() {
  const selectedId = useDocStore((s) => s.selectedNodeId);
  const selectedEdgeId = useDocStore((s) => s.selectedEdgeId);
  const node = useDocStore((s) => s.nodes.find((n) => n.id === s.selectedNodeId) ?? null);
  const nodeType = useDocStore((s) => (node ? s.nodeTypes[node.data.typeId] : null));
  const edges = useDocStore((s) => s.edges);
  const updateNodeValues = useDocStore((s) => s.updateNodeValues);

  if (selectedEdgeId) {
    return <EdgeInspector edgeId={selectedEdgeId} />;
  }

  if (!node || !nodeType) {
    return (
      <aside className="panel inspector">
        <h2 className="panel__title">Inspector</h2>
        <p className="panel__hint">Select a node to edit its fields, or an edge to label it.</p>
      </aside>
    );
  }

  const values = node.data.values;
  const setField = (name: string, value: unknown) =>
    updateNodeValues(node.id, { ...values, [name]: value });

  return (
    <aside className="panel inspector">
      <h2 className="panel__title">Inspector</h2>

      <div className="inspector__meta">
        <div>
          <span className="muted">Type</span>
          <strong style={{ color: nodeType.color }}> {nodeType.label}</strong>
        </div>
        <div className="muted inspector__id">id: {node.id}</div>
      </div>

      <h3 className="inspector__section">Fields</h3>
      {nodeType.fields.length === 0 && <p className="muted">This type has no fields.</p>}
      {nodeType.fields.map((field) => (
        <div className="field-row" key={field.name}>
          <label className="field-row__label">
            {field.name} <span className="muted">({field.type})</span>
          </label>
          <FieldEditor
            field={field}
            value={values[field.name]}
            onChange={(v) => setField(field.name, v)}
          />
        </div>
      ))}

      <h3 className="inspector__section">Ports</h3>
      {nodeType.ports.length === 0 && <p className="muted">This type has no ports.</p>}
      {nodeType.ports.map((port) => {
        const targets = selectedId
          ? edges
              .filter((e) => e.source === selectedId && (e.sourceHandle ?? null) === port.name)
              .map((e) => e.target)
          : [];
        return (
          <div className="inspector__port" key={port.name}>
            <span className="inspector__port-name">{port.name}</span>
            <span className="muted">
              {targets.length ? `→ ${targets.join(", ")}` : "not connected"}
              {port.max !== null ? ` (max ${port.max})` : " (unlimited)"}
            </span>
          </div>
        );
      })}
    </aside>
  );
}
