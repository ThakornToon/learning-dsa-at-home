# DSA Visual Builder

A drag-and-drop teaching tool for **Data Structures & Algorithms**. Design your own
node types (fields + ports), drop them on a canvas, and wire them together to build
real data structures — linked lists, trees, graphs, and anything you invent.

See [DESIGN.md](DESIGN.md) for the full design spec.

## Quick start

```bash
npm install
npm run dev      # http://localhost:5173
```

Other scripts:

```bash
npm run build    # type-check + production build to dist/
npm run preview  # preview the production build
```

## How to use

1. **Drag** a node type from the left **Palette** onto the canvas.
2. **Connect** nodes by dragging from a node's port (circle) to another node's left
   handle. Ports enforce their `max` (e.g. a Tree Node's `left`/`right` accept 1 each).
3. **Edit** a selected node's fields in the right **Inspector** — including nested
   `object` fields and `array` fields (add/remove items). **Click an edge** to give it
   a label (e.g. "left child", edge weight) or toggle its arrowhead off for undirected
   graphs.
4. **Create / edit / delete node types** on each palette row: *+ New Node Type*,
   the ✎ to edit an existing type (fields are migrated on existing nodes), and the ×
   to delete (blocked while nodes still use it). Fields support `object` nesting up to
   3 levels deep.
5. **Animate** an algorithm from the *▶ Animate…* menu:
   - **BFS / DFS** graph traversal (start = selected node, or the first node)
   - **Tree preorder / inorder / postorder** (ordered by `left`/`right` ports)
   - **Bubble / selection / insertion sort** on a left-to-right row of numeric nodes
     (try the *Array (unsorted)* example)
   - **Dijkstra** shortest paths — edge labels are read as weights (non-numeric = 1);
     each node gets a distance badge (try the *Weighted Graph* example)
   - **MST — Kruskal / Prim** — edges colour as tree (green), candidate (amber) or
     rejected (faded red), with the running total weight
   - **A\*** — choose *A\* — pick a goal node* from the menu, then click the goal node;
     it uses straight-line distance for both cost and heuristic, and highlights the
     found path in green

   A playback bar (with a colour legend) appears with play/pause, step, scrubber and
   speed. Nodes light up as **current** (amber), **visited** (green), **frontier** (blue)
   or **unvisited** (dim); the queue/stack/output/priority-queue is shown, sorting swaps
   the displayed values in place, and Dijkstra shows a shortest-distance badge per node.
   The **GIF** button records the whole animation to an animated GIF for slides;
   **▭ Area** lets you drag a rectangle on the canvas first and records just that
   region (the GIF is cropped to the shape you draw — Esc to cancel).

### Saving, sharing, autosave

Your work is **auto-saved to the browser** and restored on the next visit; an empty
canvas shows a welcome screen with one-click templates. **Save** downloads a `.dsa.json`
file; **Open** loads one; **Share** copies a link that encodes the whole diagram in the
URL — open it anywhere to see the exact same document. **Export** produces a PNG or a
crisp **SVG**. **New** clears the canvas (and the autosave). **▷ Present** opens a
full-screen projector view (Esc to exit), and **Examples…** loads a ready-made document
(linked list, tree, stack, queue, hash table, adjacency list, weighted graph, object+array).

### Editing shortcuts

| Action | How |
|---|---|
| Undo / Redo | Toolbar buttons, or `⌘Z` / `⇧⌘Z` (`Ctrl` on Windows) |
| Duplicate selected node | `⌘D` / `Ctrl+D` |
| Auto-arrange layout | *⤢ Layout* button (dagre, top-down) |
| Delete node / edge | `Backspace` (connected edges are removed too) |

## Project layout

| Path | Purpose |
|---|---|
| `src/model/` | Types, built-in node types, defaults, connection validation |
| `src/store/` | Zustand stores (document + undo/redo, and animation playback) |
| `src/canvas/` | React Flow canvas, custom node renderer, dagre layout |
| `src/panels/` | Palette, Inspector, field editors, node-type editor, playback bar |
| `src/algorithms/` | Graph/tree/sort/shortest-path/MST algorithms → animation steps |
| `src/io/` | JSON save/load, PNG export, localStorage + share-link persistence |
| `src/examples/` | Ready-made demo documents |

## Deploy (public web)

The app is a **100% static, client-side** bundle — no backend, no database. Everything
lives in the browser (autosave in `localStorage`, sharing via a `#doc=…` URL hash), so it
can be hosted on any static host. Build once and deploy the `dist/` folder:

```bash
npm run build      # outputs static files to dist/
```

- **Netlify / Cloudflare Pages / Render** — build command `npm run build`, publish
  directory `dist`. Works out of the box.
- **Vercel** — framework preset **Vite**; it detects `npm run build` → `dist`.
- **GitHub Pages** — Pages serves the site under `https://<user>.github.io/<repo>/`, i.e.
  a sub-path, so set Vite's base to the repo name and deploy `dist/` (e.g. via the
  `gh-pages` package or an Actions workflow):

  ```ts
  // vite.config.ts
  export default defineConfig({
    plugins: [react()],
    base: "/<repo>/",           // e.g. "/dsa-visual-builder/"
    server: { port: Number(process.env.PORT) || 5173, open: false },
  });
  ```

  On a custom domain or a user/organisation page (served at the root), leave `base` as the
  default `"/"`.

Notes:

- **No SPA redirect rules needed.** Share links use the URL *hash* (`#doc=…`), which never
  hits the server, so there are no deep-link 404s to configure.
- **Serve over HTTPS.** "Share" uses the async clipboard API, which browsers only allow on
  secure origins (all the hosts above serve HTTPS by default).

## Tech

React + TypeScript + Vite, [@xyflow/react](https://reactflow.dev) for the node editor,
Zustand for state, dagre for auto-layout, html-to-image for PNG export.

## Extending

The step-based framework in `src/algorithms/` makes a new algorithm a matter of adding
one entry to the `ALGORITHMS` registry — each `run` returns an array of `AlgoStep`
snapshots (which can carry node states, an active edge, edge states, a frontier list,
value overrides, and badges). Set `needsGoal: true` on the entry for an algorithm that
needs a second node (like A*): it appears in the same *▶ Animate…* menu, but selecting it
starts a click-to-pick flow where the user clicks the goal node (the clicked id is passed
to `run` as its fourth argument).
