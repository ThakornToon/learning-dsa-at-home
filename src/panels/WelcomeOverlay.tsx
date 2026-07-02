import { useDocStore } from "../store/useDocStore";
import { usePlaybackStore } from "../store/usePlaybackStore";
import { EXAMPLES } from "../examples";

/** Shown over an empty canvas: a friendly welcome and one-click templates. */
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
          Drag a node from the palette to start — or open a template:
        </p>
        <div className="welcome__grid">
          {Object.keys(EXAMPLES).map((name) => (
            <button key={name} className="welcome__tpl" onClick={() => open(name)}>
              {name}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
