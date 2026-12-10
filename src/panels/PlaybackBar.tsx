import { useEffect } from "react";
import { usePlaybackStore } from "../store/usePlaybackStore";
import { ALGORITHMS } from "../algorithms";
import { EXAMPLES } from "../examples";

const ALGO_BY_ID = new Map(ALGORITHMS.map((a) => [a.id, a]));

export default function PlaybackBar() {
  const steps = usePlaybackStore((s) => s.steps);
  const algoId = usePlaybackStore((s) => s.algoId);
  const current = usePlaybackStore((s) => s.current);
  const playing = usePlaybackStore((s) => s.playing);
  const loop = usePlaybackStore((s) => s.loop);
  const speed = usePlaybackStore((s) => s.speed);
  const algoLabel = usePlaybackStore((s) => s.algoLabel);
  const play = usePlaybackStore((s) => s.play);
  const pause = usePlaybackStore((s) => s.pause);
  const toggleLoop = usePlaybackStore((s) => s.toggleLoop);
  const next = usePlaybackStore((s) => s.next);
  const prev = usePlaybackStore((s) => s.prev);
  const seek = usePlaybackStore((s) => s.seek);
  const stop = usePlaybackStore((s) => s.stop);
  const setSpeed = usePlaybackStore((s) => s.setSpeed);
  const recording = usePlaybackStore((s) => s.recording);
  const record = usePlaybackStore((s) => s.record);
  const setGifRegionMode = usePlaybackStore((s) => s.setGifRegionMode);

  const onRecord = () => record();
  const onRecordArea = () => {
    pause();
    setGifRegionMode(true);
  };

  // Auto-advance while playing; loop or pause at the last step.
  useEffect(() => {
    if (!playing || !steps) return;
    const id = window.setInterval(() => {
      const s = usePlaybackStore.getState();
      if (!s.steps) return;
      if (s.current >= s.steps.length - 1) {
        if (s.loop) s.seek(0);
        else s.pause();
      } else {
        s.next();
      }
    }, speed);
    return () => window.clearInterval(id);
  }, [playing, speed, steps]);

  // Keyboard: ← / → step, Space play/pause, Esc close playback — while an animation is open.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const s = usePlaybackStore.getState();
      if (!s.steps || s.recording !== null) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable)) return;
      if (e.key === "ArrowRight") {
        e.preventDefault();
        s.pause();
        s.next();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        s.pause();
        s.prev();
      } else if (e.key === " ") {
        e.preventDefault();
        if (s.playing) s.pause();
        else s.play();
      } else if (e.key === "Escape") {
        e.preventDefault();
        s.stop();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (!steps) return null;

  const step = steps[current];
  const atEnd = current >= steps.length - 1;
  const algo = algoId ? ALGO_BY_ID.get(algoId) : undefined;
  const exampleName = step.inputNeeded && algo?.example && EXAMPLES[algo.example] ? algo.example : null;
  const hasNodeStates = Object.keys(step.states).length > 0;
  const hasEdgeStates = Boolean(step.edgeStates && Object.keys(step.edgeStates).length > 0);

  const loadExampleAndRun = () => {
    if (algo && exampleName) usePlaybackStore.getState().runAlgorithm(algo.id, EXAMPLES[exampleName]);
  };

  return (
    <>
      {(hasNodeStates || hasEdgeStates) && (
        <div className="playbar__legend">
          {hasNodeStates && (
            <>
              <span><i style={{ background: "#f59e0b" }} />current</span>
              <span><i style={{ background: "#22c55e" }} />visited</span>
              <span><i style={{ background: "#3b82f6" }} />frontier</span>
              <span><i style={{ background: "#cbd2dd" }} />unvisited</span>
            </>
          )}
          {hasEdgeStates && (
            <>
              {hasNodeStates && <span className="playbar__legend-sep">|</span>}
              <span><i style={{ background: "#22c55e" }} />selected edge</span>
              <span><i style={{ background: "#f59e0b" }} />candidate</span>
              <span><i style={{ background: "#ef4444" }} />rejected</span>
            </>
          )}
        </div>
      )}
      <div className="playbar">
      <div className="playbar__controls">
        <button className="playbar__btn" title="Restart" onClick={() => seek(0)}>⏮</button>
        <button className="playbar__btn" title="Step back (←)" onClick={prev} disabled={current === 0}>◀</button>
        <button className="playbar__btn playbar__btn--play" title={playing ? "Pause (Space)" : "Play (Space)"} onClick={() => (playing ? pause() : play())}>
          {playing ? "⏸" : atEnd ? "↻" : "▶"}
        </button>
        <button className="playbar__btn" title="Step forward (→)" onClick={next} disabled={atEnd}>▶</button>
        <button
          className={`playbar__btn${loop ? " playbar__btn--active" : ""}`}
          title={loop ? "Looping enabled" : "Loop playback"}
          aria-pressed={loop}
          onClick={toggleLoop}
        >
          🔁
        </button>
        <button
          className="playbar__btn playbar__btn--wide"
          title="Export the whole diagram as a GIF"
          onClick={onRecord}
          disabled={recording !== null}
        >
          {recording !== null ? "…" : "GIF"}
        </button>
        <button
          className="playbar__btn playbar__btn--wide"
          title="Drag a region on the canvas, then export just that area as a GIF"
          onClick={onRecordArea}
          disabled={recording !== null}
        >
          ▭ Area
        </button>
        <button className="playbar__btn" title="Close animation (Esc)" onClick={stop} disabled={recording !== null}>✕</button>
      </div>

      <div className="playbar__main">
        <div className="playbar__top">
          <span className="playbar__algo">
            {algoLabel}
            {algo?.complexity && <span className="playbar__complexity">{algo.complexity}</span>}
          </span>
          <span className="playbar__count">step {current + 1} / {steps.length}</span>
        </div>
        <input
          className="playbar__scrub"
          type="range"
          min={0}
          max={steps.length - 1}
          value={current}
          onChange={(e) => seek(Number(e.target.value))}
          aria-label="Animation step"
        />
        <div className="playbar__note">
          {recording !== null ? (
            <span className="playbar__frontier">{recording}</span>
          ) : (
            <>
              <span className="playbar__note-text">{step.note}</span>
              {exampleName && (
                <button className="playbar__loadex" onClick={loadExampleAndRun}>
                  Load “{exampleName}” &amp; run
                </button>
              )}
              {step.frontier.length > 0 && (
                <span className="playbar__frontier">
                  {step.frontierLabel}: [{step.frontier.join(", ")}]
                </span>
              )}
            </>
          )}
        </div>
      </div>

      <label className="playbar__speed">
        Speed
        <input
          type="range"
          min={200}
          max={1500}
          step={100}
          value={1700 - speed}
          onChange={(e) => setSpeed(1700 - Number(e.target.value))}
        />
      </label>
      </div>
    </>
  );
}
