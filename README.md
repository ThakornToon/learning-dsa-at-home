# DSA Visual Builder

A drag-and-drop teaching tool for **Data Structures & Algorithms**. Design your own
node types (fields + ports), drop them on a canvas, and wire them together to build
real data structures — linked lists, trees, graphs, and anything you invent. Then
**animate 54 classic algorithms** over your diagram — traversals, sorts, binary search, shortest
paths, MST, dynamic programming (with a step-by-step table), string matching (KMP), greedy,
NP-hard, caching, and structural tree/heap/trie/segment-tree operations — and export the result as a GIF.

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

1. **Drag or click** a node type from the left **Palette** onto the canvas (or use the **Quick Generators**).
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
5. **Animate** one of **54 algorithms** from the *▶ Animate…* searchable picker (`⌘K` / `Ctrl+K`).
   Entries suited to the current canvas show **Ready**; others show **Auto: &lt;Example&gt;** and
   automatically load their matching example when clicked. The playback bar has play/pause (`Space`),
   loop (`🔁`), step (`←`/`→`), a scrubber, speed, `Esc` to close, and the algorithm's **time complexity**.
   Nodes light up as **current** (amber), **visited** (green), **frontier** (blue) or **unvisited**
   (dim), with the queue/stack/output/PQ shown alongside; start = the selected node
   (or the first one), and edge labels are read as weights where relevant.

   | Group | Algorithms | Try with |
   |---|---|---|
   | Graph traversal | BFS, DFS, Bipartite check (2-coloring), Tarjan's bridges, Strongly connected components (Kosaraju — `#n` badges), Topological sort (DFS & Kahn's BFS) | *Weighted Graph*, *Directed Graph (SCC)*, *Course Prerequisites (DAG)* |
   | Trees | Preorder / inorder / postorder / level-order, BST search (select the target node first) | *Binary Tree* |
   | Sorting & searching | Binary search (select target cell); Bubble, selection, insertion, merge, quick, heap, counting, radix (LSD) sort; Quickselect (select a cell = rank); Counting inversions | *Array (unsorted)*, *Sorted Array (Binary Search)* |
   | Shortest path | Dijkstra (distance badges), Bellman-Ford (negative weights, flags negative cycles), A* (click a goal node) | *Weighted Graph*, *Negative-weight Graph (Bellman-Ford)* |
   | Minimum spanning tree | Kruskal, Prim — tree / candidate / rejected edge colours with the running total | *Weighted Graph* |
   | Dynamic programming | Weighted independent set, LIS, 0/1 Knapsack, Coin change, LCS, Edit distance, Sequence alignment (Needleman–Wunsch), Optimal BST, Floyd–Warshall — each fills a **DP table** step by step | *Knapsack (items + capacity)*, *Coin Change (coins + amount)*, *Sequence Alignment*, *Array (unsorted)* |
   | String matching | KMP pattern matching (builds LPS table, then slides pattern over text) | *String Matching (KMP)* |
   | Greedy | Interval scheduling, Huffman coding (codes as badges), Union–Find (rank + path compression) | *Intervals (scheduling)*, *Huffman (symbol frequencies)* |
   | Randomized & NP-hard | Karger min-cut, Vertex cover (2-approximation), Max cut (local search) | *Weighted Graph* |
   | Hashing & caching | Hash table (linear probing), Bloom filter, LRU Cache (capacity 3) | *Array (unsorted)* |
   | Structural (trees & DS) | BST insert, AVL tree insert (LL/RR/LR/RL rotations), Tree rotation, Binary min-heap, Trie (insert & search), Segment tree (build & range sum), Huffman tree — **builds / re-shapes its own graph** on the canvas | *Array (unsorted)*, *Sorted Array (Binary Search)*, *Binary Tree*, *Trie Words (Build & Search)*, *Huffman (symbol frequencies)* |

   The **GIF** button records the whole animation for slides — a DP table is composited
   into every frame, and structural runs are framed to the tree they build; **▭ Area**
   records just a rectangle you drag on the canvas first (Esc to cancel).

### Saving, sharing, autosave

Your work is **auto-saved to the browser** and restored on the next visit; an empty
canvas shows a welcome screen with one-click templates. **Save** downloads a `.dsa.json`
file; **Open** loads one; **Share** copies a link that encodes the whole diagram in the
URL — open it anywhere to see the exact same document. **Export** produces a PNG or a
crisp **SVG**. **New** clears the canvas (and the autosave). **▷ Present** opens a
full-screen projector view (Esc to exit), **🌙 / ☀️** toggles dark mode, and **Examples…** loads one of 23 ready-made documents, grouped into *Data structures*, *Graphs* and *Algorithm inputs*.

### Editing shortcuts

| Action | How |
|---|---|
| Undo / Redo | Toolbar buttons, or `⌘Z` / `⇧⌘Z` (`Ctrl` on Windows) |
| Duplicate selected node | `⌘D` / `Ctrl+D` |
| Auto-arrange layout | *⤢ Layout…* menu (`Top → Bottom` or `Left → Right` dagre) |
| Search algorithms | `⌘K` / `Ctrl+K` or *▶ Animate…* |
| Flip edge direction | Click an edge → *⇄ Flip direction* in Inspector |
| Delete node / edge | `Backspace` (connected edges are removed too) |
| Step animation | `←` / `→` (while the playback bar is open) |
| Play / pause animation | `Space` |

## Project layout

| Path | Purpose |
|---|---|
| `src/model/` | Types, built-in node types, defaults, connection validation |
| `src/store/` | Zustand stores (document + undo/redo, and animation playback) |
| `src/canvas/` | React Flow canvas, custom node renderer, dagre layout |
| `src/panels/` | Palette, Inspector, field editors, node-type editor, playback bar, DP-table panel |
| `src/algorithms/` | 54 modularized algorithms (`graph`, `trees`, `sorting`, `shortestPath`, `mst`, `dp`, `strings`, `greedy`, `npHard`, `hashing`, `structural`) → animation steps |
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
value overrides, badges, and a `table`). Entries can be organised under a `group`
heading in the *▶ Animate…* menu. Set `needsGoal: true` on the entry for an algorithm
that needs a second node (like A*): it appears in the same menu, but selecting it starts
a click-to-pick flow where the user clicks the goal node (the clicked id is passed to
`run` as its fourth argument).

For **dynamic-programming** algorithms, a step can also carry a `table: DpTable` (column
and row headers plus a grid of `{ text, state }` cells, where `state` is
`active`/`dep`/`path`/`pivot`). Whenever the current step has a table, `DpTablePanel`
renders it above the playback bar — so a new DP algorithm is still just one `run` that
returns table-bearing steps, and it reuses all the existing play/step/scrub/GIF controls.

For **structural** algorithms (BST insert, rotations, tree-building) a step carries a
`graph: StepGraph` — its own `{ id, value, label, x, y }` nodes and `{ source, target,
sourceHandle }` edges. When a step has one, the canvas renders *that* graph instead of the
document (as read-only `TreeNode`s), so an algorithm can grow or rewire the tree frame by
frame; node `states`, `badges` and edge labels still apply on top.
