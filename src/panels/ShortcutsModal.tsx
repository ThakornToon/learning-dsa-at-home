import { useEffect } from "react";

export default function ShortcutsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const rows: [string, string][] = [
    ["⌘K / Ctrl+K", "Open algorithm picker"],
    ["Space", "Play / pause animation"],
    ["← / →", "Step backward / forward"],
    ["Esc", "Close animation, picker, or presentation"],
    ["⌘Z / ⇧⌘Z", "Undo / Redo"],
    ["⌘D / Ctrl+D", "Duplicate selected node"],
    ["Double-click node", "Jump to Inspector value input"],
    ["Backspace / Delete", "Delete selected node or edge"],
  ];

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Shortcuts and guide">
        <div className="algo-picker__head">
          <h2 className="modal__title" style={{ margin: 0 }}>Keyboard Shortcuts & Tips</h2>
          <button className="btn btn--small" onClick={onClose}>Esc</button>
        </div>
        <div className="shortcuts-list">
          {rows.map(([key, desc]) => (
            <div key={key} className="shortcuts-row">
              <kbd className="kbd">{key}</kbd>
              <span>{desc}</span>
            </div>
          ))}
        </div>
        <p className="muted" style={{ fontSize: 12, marginTop: 14, marginBottom: 0 }}>
          Tip: Click an edge to label its weight or toggle/flip its direction. Picking any algorithm
          with incompatible canvas nodes automatically loads its matching example.
        </p>
      </div>
    </div>
  );
}
