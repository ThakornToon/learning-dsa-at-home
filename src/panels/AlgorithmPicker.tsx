import { useEffect, useMemo, useRef, useState } from "react";
import { ALGORITHMS, isSuited, type AlgoDef } from "../algorithms";
import { EXAMPLES } from "../examples";
import { useDocStore } from "../store/useDocStore";
import { usePlaybackStore } from "../store/usePlaybackStore";

interface Props {
  open: boolean;
  onClose: () => void;
}

const GROUPS = ["All", ...Array.from(new Set(ALGORITHMS.map((a) => a.group ?? "Other")))];

export default function AlgorithmPicker({ open, onClose }: Props) {
  const nodes = useDocStore((s) => s.nodes);
  const edges = useDocStore((s) => s.edges);
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState("All");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    const raf = requestAnimationFrame(() => inputRef.current?.focus());
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  const suitedById = useMemo(
    () => new Map(ALGORITHMS.map((a) => [a.id, nodes.length === 0 || isSuited(a.id, nodes, edges)])),
    [nodes, edges],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ALGORITHMS.filter((a) => {
      if (group !== "All" && (a.group ?? "Other") !== group) return false;
      if (!q) return true;
      return (
        a.label.toLowerCase().includes(q) ||
        (a.group ?? "").toLowerCase().includes(q) ||
        (a.complexity ?? "").toLowerCase().includes(q) ||
        (a.example ?? "").toLowerCase().includes(q)
      );
    });
  }, [query, group]);

  if (!open) return null;

  const runAlgo = (algo: AlgoDef) => {
    const suited = nodes.length > 0 && isSuited(algo.id, nodes, edges);
    const doc = !suited && algo.example ? EXAMPLES[algo.example] : undefined;
    usePlaybackStore.getState().runAlgorithm(algo.id, doc);
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal algo-picker" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Choose an algorithm">
        <div className="algo-picker__head">
          <h2 className="modal__title" style={{ margin: 0 }}>Animate Algorithm ({ALGORITHMS.length})</h2>
          <button className="btn btn--small" onClick={onClose}>Esc</button>
        </div>

        <input
          ref={inputRef}
          className="input algo-picker__search"
          type="search"
          placeholder="Search algorithms (e.g. AVL, KMP, Dijkstra, Coin, Trie, Sort…)"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && filtered.length > 0) {
              e.preventDefault();
              runAlgo(filtered[0]);
            }
          }}
        />

        <div className="algo-picker__chips">
          {GROUPS.map((g) => (
            <button
              key={g}
              className={`chip${group === g ? " chip--active" : ""}`}
              onClick={() => setGroup(g)}
            >
              {g}
            </button>
          ))}
        </div>

        <div className="algo-picker__list">
          {filtered.length === 0 && (
            <p className="muted" style={{ textAlign: "center", padding: "24px 0" }}>
              No matching algorithms found.
            </p>
          )}
          {filtered.map((a) => {
            const readyOnCanvas = nodes.length > 0 && suitedById.get(a.id);
            return (
              <button key={a.id} className="algo-item" onClick={() => runAlgo(a)}>
                <div className="algo-item__main">
                  <span className="algo-item__title">{a.label}</span>
                  <span className="algo-item__group">{a.group}</span>
                </div>
                <div className="algo-item__meta">
                  {a.complexity && <span className="playbar__complexity">{a.complexity}</span>}
                  {readyOnCanvas ? (
                    <span className="algo-item__badge algo-item__badge--ready">Ready</span>
                  ) : (
                    a.example && (
                      <span className="algo-item__badge" title={`Loads "${a.example}" and runs`}>
                        Auto: {a.example}
                      </span>
                    )
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
