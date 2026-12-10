import { useDocStore } from "../store/useDocStore";
import { usePlaybackStore } from "../store/usePlaybackStore";
import { EXAMPLES, EXAMPLE_GROUPS } from "../examples";
import { ALGORITHMS } from "../algorithms";

/** Shown over an empty canvas: a friendly welcome and grouped one-click templates. */
export default function WelcomeOverlay() {
  const empty = useDocStore((s) => s.nodes.length === 0);
  const loadDocument = useDocStore((s) => s.loadDocument);
  const animating = usePlaybackStore((s) => s.steps !== null);

  if (!empty || animating) return null;

  const open = (name: string) => {
    usePlaybackStore.getState().stop();
    loadDocument(EXAMPLES[name]);
  };

  return (
    <div className="welcome">
      <div className="welcome__card">
        <h1 className="welcome__title">DSA Visual Builder</h1>
        <p className="welcome__sub">
          Drag or click nodes from the palette, wire ports together, and animate{" "}
          <strong>{ALGORITHMS.length} algorithms</strong> — or start with a template:
        </p>
        <div className="welcome__groups">
          {EXAMPLE_GROUPS.map((g) => (
            <div key={g.label} className="welcome__group">
              <div className="welcome__group-title">{g.label}</div>
              <div className="welcome__grid">
                {g.items
                  .filter((name) => EXAMPLES[name])
                  .map((name) => (
                    <button key={name} className="welcome__tpl" onClick={() => open(name)}>
                      {name}
                    </button>
                  ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
