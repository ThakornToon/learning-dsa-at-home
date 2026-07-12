import { usePlaybackStore } from "../store/usePlaybackStore";

/**
 * Renders the current step's dynamic-programming table, if it has one.
 * NOTE: the GIF exporter locates this panel by its `.dptable` class to composite
 * the table into every frame (src/io/exportGif.ts) — keep the class name in sync.
 */
export default function DpTablePanel() {
  const table = usePlaybackStore((s) => (s.steps ? s.steps[s.current]?.table : undefined));
  if (!table) return null;

  return (
    <div className="dptable">
      {table.caption && <div className="dptable__cap">{table.caption}</div>}
      <div className="dptable__scroll">
        <table className="dptable__grid">
          <thead>
            <tr>
              <th className="dptable__corner">{table.cornerLabel ?? ""}</th>
              {table.colHeaders.map((h, c) => (
                <th key={c}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row, r) => (
              <tr key={r}>
                <th>{table.rowHeaders[r]}</th>
                {row.map((cell, c) => (
                  <td key={c} className={cell.state ? `dptable__cell--${cell.state}` : undefined}>
                    {cell.text}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="dptable__legend">
        <span><i className="dptable__sw dptable__sw--active" />current cell</span>
        <span><i className="dptable__sw dptable__sw--dep" />used to compute it</span>
        <span><i className="dptable__sw dptable__sw--path" />solution path</span>
        <span><i className="dptable__sw dptable__sw--pivot" />pivot row/col</span>
      </div>
    </div>
  );
}
