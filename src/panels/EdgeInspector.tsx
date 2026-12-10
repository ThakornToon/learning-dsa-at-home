import { useDocStore } from "../store/useDocStore";

export default function EdgeInspector({ edgeId }: { edgeId: string }) {
  const edge = useDocStore((s) => s.edges.find((e) => e.id === edgeId) ?? null);
  const updateEdgeLabel = useDocStore((s) => s.updateEdgeLabel);
  const setEdgeDirected = useDocStore((s) => s.setEdgeDirected);
  const reverseEdge = useDocStore((s) => s.reverseEdge);

  if (!edge) {
    return (
      <aside className="panel inspector">
        <h2 className="panel__title">Inspector</h2>
        <p className="panel__hint">Select a node or edge.</p>
      </aside>
    );
  }

  const directed = Boolean(edge.markerEnd);
  const label = typeof edge.label === "string" ? edge.label : "";

  return (
    <aside className="panel inspector">
      <h2 className="panel__title">Inspector</h2>

      <div className="inspector__meta">
        <div>
          <span className="muted">Edge</span>
          <strong> {edge.source} → {edge.target}</strong>
        </div>
        <div className="muted inspector__id">
          id: {edge.id}
          {edge.sourceHandle ? ` · via ${edge.sourceHandle}` : ""}
        </div>
      </div>

      <h3 className="inspector__section">Label</h3>
      <div className="field-row">
        <input
          className="input"
          type="text"
          value={label}
          placeholder="e.g. left child, weight 5"
          onChange={(e) => updateEdgeLabel(edge.id, e.target.value)}
        />
      </div>

      <h3 className="inspector__section">Style</h3>
      <label className="inspector__toggle">
        <input
          type="checkbox"
          checked={directed}
          onChange={(e) => setEdgeDirected(edge.id, e.target.checked)}
        />
        <span>Show arrowhead (directed)</span>
      </label>
      <p className="muted inspector__hint-sm">Turn off for undirected graph edges.</p>

      <div style={{ marginTop: 14 }}>
        <button className="btn btn--small" onClick={() => reverseEdge(edge.id)}>
          ⇄ Flip direction
        </button>
      </div>
    </aside>
  );
}
