import { useEffect, useRef, useState } from "react";
import { ReactFlowProvider } from "@xyflow/react";
import Canvas from "./canvas/Canvas";
import Palette from "./panels/Palette";
import Inspector from "./panels/Inspector";
import { useDocStore } from "./store/useDocStore";
import { usePlaybackStore } from "./store/usePlaybackStore";
import PlaybackBar from "./panels/PlaybackBar";
import DpTablePanel from "./panels/DpTablePanel";
import AlgorithmPicker from "./panels/AlgorithmPicker";
import ShortcutsModal from "./panels/ShortcutsModal";
import { downloadDocument, readDocumentFile } from "./io/saveLoad";
import { exportPng, exportSvg } from "./io/exportImage";
import {
  clearLocal,
  decodeDocFromHash,
  encodeDocToHash,
  loadLocal,
  saveLocal,
} from "./io/persist";
import { EXAMPLES, EXAMPLE_GROUPS } from "./examples";
import type { LayoutDirection } from "./canvas/layout";

const THEME_KEY = "dsa-visual-builder:theme";

function isEditingField() {
  const el = document.activeElement;
  return !!el && ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName);
}

export default function App() {
  const newDocument = useDocStore((s) => s.newDocument);
  const loadDocument = useDocStore((s) => s.loadDocument);
  const getDocument = useDocStore((s) => s.getDocument);
  const nodes = useDocStore((s) => s.nodes);
  const lastError = useDocStore((s) => s.lastError);
  const clearError = useDocStore((s) => s.clearError);
  const undo = useDocStore((s) => s.undo);
  const redo = useDocStore((s) => s.redo);
  const duplicateSelected = useDocStore((s) => s.duplicateSelected);
  const applyAutoLayout = useDocStore((s) => s.applyAutoLayout);
  const requestFit = useDocStore((s) => s.requestFit);
  const canUndo = useDocStore((s) => s.past.length > 0);
  const canRedo = useDocStore((s) => s.future.length > 0);
  const pending = usePlaybackStore((s) => s.pending);
  const [present, setPresent] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [dark, setDark] = useState(() => {
    try {
      return localStorage.getItem(THEME_KEY) === "dark";
    } catch {
      return false;
    }
  });
  const [notice, setNotice] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    try {
      localStorage.setItem(THEME_KEY, dark ? "dark" : "light");
    } catch {
      /* ignore */
    }
  }, [dark]);

  // Restore from a shared URL (priority) or the last auto-saved document.
  useEffect(() => {
    const fromHash = decodeDocFromHash(window.location.hash);
    if (fromHash) {
      loadDocument(fromHash);
      return;
    }
    const local = loadLocal();
    if (local && local.nodes.length) loadDocument(local);
  }, [loadDocument]);

  // Auto-save the document to localStorage (debounced) on any change.
  useEffect(() => {
    let timer: number | undefined;
    const unsub = useDocStore.subscribe(() => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => saveLocal(useDocStore.getState().getDocument()), 500);
    });
    return () => {
      window.clearTimeout(timer);
      unsub();
    };
  }, []);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 2500);
    return () => clearTimeout(t);
  }, [notice]);

  const onShare = async () => {
    const url = `${window.location.origin}${window.location.pathname}#${encodeDocToHash(getDocument())}`;
    window.history.replaceState(null, "", url);
    try {
      await navigator.clipboard.writeText(url);
      setNotice("Share link copied to clipboard");
    } catch {
      setNotice("Share link is now in the address bar");
    }
  };

  const onNew = () => {
    usePlaybackStore.getState().stop();
    clearLocal();
    newDocument();
  };

  const togglePresent = (on: boolean) => {
    setPresent(on);
    requestAnimationFrame(() => requestFit());
  };

  useEffect(() => {
    if (!lastError) return;
    const t = setTimeout(clearError, 3000);
    return () => clearTimeout(t);
  }, [lastError, clearError]);

  // Keyboard shortcuts (⌘K opens picker even while editing; others ignored inside inputs).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPickerOpen((o) => !o);
        return;
      }
      if (isEditingField()) return;
      if (mod && e.key.toLowerCase() === "z") {
        e.preventDefault();
        e.shiftKey ? redo() : undo();
      } else if (mod && e.key.toLowerCase() === "d") {
        e.preventDefault();
        duplicateSelected();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, redo, duplicateSelected]);

  // Esc exits presentation mode.
  useEffect(() => {
    if (!present) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") togglePresent(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [present]);

  // Esc cancels goal-picking (e.g. A*).
  useEffect(() => {
    if (!pending) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") usePlaybackStore.getState().setPending(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pending]);

  const onOpenFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      usePlaybackStore.getState().stop();
      loadDocument(await readDocumentFile(file));
    } catch (err) {
      alert(`Could not open file: ${(err as Error).message}`);
    }
    e.target.value = "";
  };

  return (
    <ReactFlowProvider>
      <div className="app">
        <header className="topbar">
          <div className="topbar__brand">DSA Visual Builder</div>
          <div className="topbar__actions">
            <button className="btn" onClick={onNew}>New</button>
            <button className="btn" onClick={() => fileInput.current?.click()}>Open</button>
            <button className="btn" onClick={() => downloadDocument(getDocument())}>Save</button>
            <button className="btn" onClick={onShare} title="Copy a shareable link">Share</button>
            <span className="topbar__sep" />
            <button className="btn" onClick={undo} disabled={!canUndo} title="Undo (⌘Z)">↶ Undo</button>
            <button className="btn" onClick={redo} disabled={!canRedo} title="Redo (⇧⌘Z)">↷ Redo</button>
            <select
              className="btn"
              defaultValue=""
              title="Auto layout direction (dagre)"
              onChange={(e) => {
                applyAutoLayout(e.target.value as LayoutDirection);
                e.target.value = "";
                e.target.blur();
              }}
            >
              <option value="" disabled>⤢ Layout…</option>
              <option value="TB">Top → Bottom</option>
              <option value="LR">Left → Right</option>
            </select>
            <button
              className="btn btn--primary"
              onClick={() => setPickerOpen(true)}
              title="Browse & search algorithms (⌘K)"
            >
              ▶ Animate…
            </button>
            <span className="topbar__sep" />
            <button className="btn" onClick={() => togglePresent(true)} title="Presentation mode">▷ Present</button>
            <select
              className="btn"
              defaultValue=""
              onChange={(e) => {
                if (e.target.value === "png") exportPng(nodes);
                else if (e.target.value === "svg") exportSvg(nodes);
                e.target.value = "";
              }}
            >
              <option value="" disabled>Export…</option>
              <option value="png">PNG image</option>
              <option value="svg">SVG (vector)</option>
            </select>
            <select
              className="btn"
              defaultValue=""
              onChange={(e) => {
                const ex = EXAMPLES[e.target.value];
                if (ex) {
                  usePlaybackStore.getState().stop();
                  loadDocument(ex);
                }
                e.target.value = "";
              }}
            >
              <option value="" disabled>Examples…</option>
              {EXAMPLE_GROUPS.map((g) => (
                <optgroup key={g.label} label={g.label}>
                  {g.items.filter((name) => EXAMPLES[name]).map((name) => (
                    <option key={name} value={name}>{name}</option>
                  ))}
                </optgroup>
              ))}
            </select>
            <span className="topbar__sep" />
            <button
              className="btn"
              onClick={() => setDark((d) => !d)}
              title={dark ? "Switch to light theme" : "Switch to dark theme"}
              aria-label="Toggle theme"
            >
              {dark ? "☀️" : "🌙"}
            </button>
            <button className="btn" onClick={() => setHelpOpen(true)} title="Keyboard shortcuts">?</button>
            <input
              ref={fileInput}
              type="file"
              accept=".json,application/json"
              hidden
              onChange={onOpenFile}
            />
          </div>
        </header>

        <main className={`workspace${present ? " workspace--present" : ""}`}>
          {!present && <Palette />}
          <Canvas />
          {!present && <Inspector />}
        </main>

        {pending && (
          <div className="pickgoal-banner">
            Click the <strong>goal</strong> node — Esc to cancel
          </div>
        )}

        <div className="bottom-dock">
          <DpTablePanel />
          <PlaybackBar />
        </div>

        <AlgorithmPicker open={pickerOpen} onClose={() => setPickerOpen(false)} />
        <ShortcutsModal open={helpOpen} onClose={() => setHelpOpen(false)} />

        {present && (
          <button className="present-exit" onClick={() => togglePresent(false)}>
            Exit presentation (Esc)
          </button>
        )}
        {lastError && <div className="toast">{lastError}</div>}
        {notice && <div className="toast toast--ok">{notice}</div>}
      </div>
    </ReactFlowProvider>
  );
}
