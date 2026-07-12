import { useEffect, useMemo, useRef, useState } from "react";
import { ReactFlowProvider } from "@xyflow/react";
import Canvas from "./canvas/Canvas";
import Palette from "./panels/Palette";
import Inspector from "./panels/Inspector";
import { useDocStore } from "./store/useDocStore";
import { usePlaybackStore } from "./store/usePlaybackStore";
import { ALGORITHMS, isSuited } from "./algorithms";
import PlaybackBar from "./panels/PlaybackBar";
import DpTablePanel from "./panels/DpTablePanel";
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

function isEditingField() {
  const el = document.activeElement;
  return !!el && ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName);
}

/** The Animate menu's static structure: group heading → entries (computed once). */
const ALGO_GROUPS = Object.entries(
  ALGORITHMS.reduce<Record<string, typeof ALGORITHMS>>((groups, a) => {
    (groups[a.group ?? "Other"] ??= []).push(a);
    return groups;
  }, {}),
);

export default function App() {
  const newDocument = useDocStore((s) => s.newDocument);
  const loadDocument = useDocStore((s) => s.loadDocument);
  const getDocument = useDocStore((s) => s.getDocument);
  const nodes = useDocStore((s) => s.nodes);
  const edges = useDocStore((s) => s.edges);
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
  const [notice, setNotice] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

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
    // Let the layout reflow to the new canvas width, then re-frame.
    requestAnimationFrame(() => requestFit());
  };

  useEffect(() => {
    if (!lastError) return;
    const t = setTimeout(clearError, 3000);
    return () => clearTimeout(t);
  }, [lastError, clearError]);

  // Keyboard shortcuts (ignored while typing in a field).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isEditingField()) return;
      const mod = e.metaKey || e.ctrlKey;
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

  // Which Animate entries the current canvas can feed (recomputed only when the
  // graph changes). On an empty canvas everything stays enabled: picking an entry
  // auto-loads its matching example instead.
  const suitedById = useMemo(
    () => new Map(ALGORITHMS.map((a) => [a.id, nodes.length === 0 || isSuited(a.id, nodes, edges)])),
    [nodes, edges],
  );

  const onAnimate = (algoId: string) => {
    const algo = ALGORITHMS.find((a) => a.id === algoId);
    if (!algo) return;
    // Empty canvas: load the algorithm's matching example so the pick "just works".
    const doc =
      useDocStore.getState().nodes.length === 0 && algo.example ? EXAMPLES[algo.example] : undefined;
    if (!usePlaybackStore.getState().runAlgorithm(algo.id, doc)) {
      alert("Add a node first, then pick it as the start (or select a node before animating).");
    }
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
            <button className="btn" onClick={() => applyAutoLayout("TB")} title="Auto layout (dagre)">⤢ Layout</button>
            <select
              className="btn"
              defaultValue=""
              onChange={(e) => {
                onAnimate(e.target.value);
                e.target.value = "";
                e.target.blur(); // so Space/arrow keys control playback, not this select
              }}
            >
              <option value="" disabled>▶ Animate…</option>
              {ALGO_GROUPS.map(([group, algos]) => (
                <optgroup key={group} label={group}>
                  {algos.map((a) => (
                    <option key={a.id} value={a.id} disabled={!suitedById.get(a.id)}>
                      {a.label}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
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

        <DpTablePanel />
        <PlaybackBar />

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
