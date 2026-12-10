import type { Edge } from "@xyflow/react";
import type { AlgoDef, RFNode } from "./types";

import { bfs, bipartiteCheck, dfs, kahnTopoSort, scc, tarjanBridges, topoSort } from "./graph";
import { bstSearch, treeLevelOrder, treeTraversal } from "./trees";
import {
  binarySearch,
  bubbleSort,
  countingInversions,
  countingSort,
  heapSort,
  insertionSort,
  mergeSort,
  quickSelect,
  quickSort,
  radixSort,
  selectionSort,
} from "./sorting";
import { aStar, bellmanFord, dijkstra } from "./shortestPath";
import { kruskal, prim } from "./mst";
import {
  coinChange,
  editDistance,
  floydWarshall,
  knapsack,
  longestCommonSubsequence,
  longestIncreasingSubsequence,
  optimalBST,
  sequenceAlignment,
  weightedIndependentSet,
} from "./dp";
import { kmpSearch } from "./strings";
import { huffman, intervalScheduling, unionFind } from "./greedy";
import { kargerMinCut, maxCutLocalSearch, vertexCover } from "./npHard";
import { bloomFilter, hashTableProbing, lruCache } from "./hashing";
import { avlInsert, binaryHeapBuild, bstInsert, huffmanTree, segmentTree, treeRotation, trieInsertSearch } from "./structural";

export * from "./types";
export {
  bfs,
  dfs,
  scc,
  topoSort,
  kahnTopoSort,
  bipartiteCheck,
  tarjanBridges,
  treeTraversal,
  treeLevelOrder,
  bstSearch,
  bubbleSort,
  selectionSort,
  insertionSort,
  mergeSort,
  quickSort,
  heapSort,
  countingSort,
  radixSort,
  binarySearch,
  quickSelect,
  countingInversions,
  dijkstra,
  bellmanFord,
  aStar,
  kruskal,
  prim,
  weightedIndependentSet,
  longestIncreasingSubsequence,
  floydWarshall,
  knapsack,
  coinChange,
  sequenceAlignment,
  longestCommonSubsequence,
  editDistance,
  optimalBST,
  kmpSearch,
  intervalScheduling,
  huffman,
  unionFind,
  vertexCover,
  maxCutLocalSearch,
  kargerMinCut,
  hashTableProbing,
  bloomFilter,
  lruCache,
  bstInsert,
  treeRotation,
  huffmanTree,
  avlInsert,
  binaryHeapBuild,
  trieInsertSearch,
  segmentTree,
};

/**
 * Cheap prerequisite check for the Animate menu: `false` flags the entry as needing
 * its matching example. Mirrors each algorithm's input guard.
 */
export function isSuited(algoId: string, nodes: RFNode[], edges: Edge[]): boolean {
  const numeric = nodes.filter((n) => typeof n.data.values.value === "number").length;
  const graph = nodes.length >= 2 && edges.length >= 1;
  const treeRoot = edges.length >= 1 && nodes.some((n) => !edges.some((e) => e.target === n.id));
  const leftRight = edges.some((e) => e.sourceHandle === "left" || e.sourceHandle === "right");
  switch (algoId) {
    case "bfs":
    case "dfs":
    case "scc":
    case "topo":
    case "kahntopo":
    case "bipartite":
    case "bridges":
    case "dijkstra":
    case "bellmanford":
    case "astar":
    case "kruskal":
    case "prim":
    case "unionfind":
    case "vertexcover":
    case "maxcut":
    case "karger":
    case "floyd":
      return graph;
    case "preorder":
    case "inorder":
    case "postorder":
    case "levelorder":
      return treeRoot;
    case "bstsearch":
    case "rotate":
      return treeRoot && leftRight;
    case "bubble":
    case "selection":
    case "insertion":
    case "merge":
    case "quick":
    case "heap":
    case "counting":
    case "radix":
    case "bsearch":
    case "inversions":
    case "huffman":
    case "huffmantree":
    case "minheap":
    case "segtree":
      return numeric >= 2;
    case "quickselect":
    case "wis":
    case "lis":
    case "optbst":
    case "hashtable":
    case "bloom":
    case "lru":
    case "bstinsert":
    case "avlinsert":
      return numeric >= 1;
    case "knapsack":
      return (
        nodes.some((n) => typeof n.data.values.weight === "number" && typeof n.data.values.value === "number") &&
        nodes.some((n) => typeof n.data.values.capacity === "number" && (n.data.values.capacity as number) >= 1)
      );
    case "coinchange":
      return (
        nodes.some((n) => typeof n.data.values.coin === "number" && (n.data.values.coin as number) > 0) &&
        nodes.some((n) => typeof n.data.values.amount === "number" && (n.data.values.amount as number) >= 1)
      );
    case "alignment":
    case "lcs":
    case "editdist":
      return nodes.filter((n) => typeof n.data.values.seq === "string" && (n.data.values.seq as string).length > 0).length >= 2;
    case "kmp":
      return (
        nodes.some((n) => typeof n.data.values.text === "string" && (n.data.values.text as string).length > 0) &&
        nodes.some((n) => typeof n.data.values.pattern === "string" && (n.data.values.pattern as string).length > 0)
      );
    case "trie":
      return nodes.some((n) => typeof n.data.values.word === "string" && (n.data.values.word as string).trim().length > 0);
    case "interval":
      return nodes.some((n) => typeof n.data.values.start === "number" && typeof n.data.values.finish === "number");
    default:
      return true;
  }
}

export const ALGORITHMS: AlgoDef[] = [
  // Graph traversal & structure
  { id: "bfs", label: "BFS (breadth-first)", group: "Graph traversal", complexity: "O(V + E)", example: "Weighted Graph", run: bfs },
  { id: "dfs", label: "DFS (depth-first)", group: "Graph traversal", complexity: "O(V + E)", example: "Weighted Graph", run: dfs },
  { id: "bipartite", label: "Bipartite check (2-coloring)", group: "Graph traversal", complexity: "O(V + E)", example: "Course Prerequisites (DAG)", run: bipartiteCheck },
  { id: "bridges", label: "Tarjan's bridges (critical edges)", group: "Graph traversal", complexity: "O(V + E)", example: "Directed Graph (SCC)", run: tarjanBridges },
  { id: "scc", label: "Strongly connected components (Kosaraju)", group: "Graph traversal", complexity: "O(V + E)", example: "Directed Graph (SCC)", run: (n, e) => scc(n, e) },
  { id: "topo", label: "Topological sort (DFS)", group: "Graph traversal", complexity: "O(V + E)", example: "Course Prerequisites (DAG)", run: (n, e) => topoSort(n, e) },
  { id: "kahntopo", label: "Topological sort (Kahn's BFS)", group: "Graph traversal", complexity: "O(V + E)", example: "Course Prerequisites (DAG)", run: (n, e) => kahnTopoSort(n, e) },

  // Trees
  { id: "preorder", label: "Tree preorder", group: "Trees", complexity: "O(n)", example: "Binary Tree", run: (n, e, s) => treeTraversal(n, e, s, "pre") },
  { id: "inorder", label: "Tree inorder", group: "Trees", complexity: "O(n)", example: "Binary Tree", run: (n, e, s) => treeTraversal(n, e, s, "in") },
  { id: "postorder", label: "Tree postorder", group: "Trees", complexity: "O(n)", example: "Binary Tree", run: (n, e, s) => treeTraversal(n, e, s, "post") },
  { id: "levelorder", label: "Tree level-order (BFS)", group: "Trees", complexity: "O(n)", example: "Binary Tree", run: treeLevelOrder },
  { id: "bstsearch", label: "BST search (pick the target node)", group: "Trees", complexity: "O(h)", example: "Binary Tree", run: bstSearch },

  // Sorting, searching & order stats
  { id: "bsearch", label: "Binary search (pick target cell)", group: "Sorting & searching", complexity: "O(log n)", example: "Sorted Array (Binary Search)", run: (n, _e, s) => binarySearch(n, s) },
  { id: "bubble", label: "Bubble sort", group: "Sorting & searching", complexity: "O(n²)", example: "Array (unsorted)", run: (n) => bubbleSort(n) },
  { id: "selection", label: "Selection sort", group: "Sorting & searching", complexity: "O(n²)", example: "Array (unsorted)", run: (n) => selectionSort(n) },
  { id: "insertion", label: "Insertion sort", group: "Sorting & searching", complexity: "O(n²)", example: "Array (unsorted)", run: (n) => insertionSort(n) },
  { id: "merge", label: "Merge sort", group: "Sorting & searching", complexity: "O(n log n)", example: "Array (unsorted)", run: (n) => mergeSort(n) },
  { id: "quick", label: "Quicksort", group: "Sorting & searching", complexity: "O(n log n) avg", example: "Array (unsorted)", run: (n) => quickSort(n) },
  { id: "heap", label: "Heapsort", group: "Sorting & searching", complexity: "O(n log n)", example: "Array (unsorted)", run: (n) => heapSort(n) },
  { id: "counting", label: "Counting sort", group: "Sorting & searching", complexity: "O(n + k)", example: "Array (unsorted)", run: (n) => countingSort(n) },
  { id: "radix", label: "Radix sort (LSD)", group: "Sorting & searching", complexity: "O(d·(n + k))", example: "Array (unsorted)", run: (n) => radixSort(n) },
  { id: "quickselect", label: "Quickselect (i-th order statistic)", group: "Sorting & searching", complexity: "O(n) avg", example: "Array (unsorted)", run: (n, _e, s) => quickSelect(n, s) },
  { id: "inversions", label: "Counting inversions", group: "Sorting & searching", complexity: "O(n log n)", example: "Array (unsorted)", run: (n) => countingInversions(n) },

  // Shortest path
  { id: "dijkstra", label: "Dijkstra (edge labels = weights)", group: "Shortest path", complexity: "O(V²) (no heap)", example: "Weighted Graph", run: dijkstra },
  { id: "bellmanford", label: "Bellman-Ford (allows negative weights)", group: "Shortest path", complexity: "O(V·E)", example: "Negative-weight Graph (Bellman-Ford)", run: bellmanFord },
  {
    id: "astar",
    label: "A* — pick a goal node",
    group: "Shortest path",
    complexity: "O(V²) (no heap)",
    example: "Weighted Graph",
    needsGoal: true,
    run: (n, e, s, goalId) => (goalId ? aStar(n, e, s, goalId) : []),
  },

  // Minimum spanning tree
  { id: "kruskal", label: "MST — Kruskal", group: "Minimum spanning tree", complexity: "O(E log E)", example: "Weighted Graph", run: (n, e) => kruskal(n, e) },
  { id: "prim", label: "MST — Prim", group: "Minimum spanning tree", complexity: "O(V·E) (no heap)", example: "Weighted Graph", run: prim },

  // Dynamic programming
  { id: "wis", label: "Weighted independent set", group: "Dynamic programming", complexity: "O(n)", example: "Array (unsorted)", run: (n) => weightedIndependentSet(n) },
  { id: "lis", label: "Longest increasing subsequence (LIS)", group: "Dynamic programming", complexity: "O(n²)", example: "Array (unsorted)", run: (n) => longestIncreasingSubsequence(n) },
  { id: "knapsack", label: "0/1 Knapsack", group: "Dynamic programming", complexity: "O(n·W)", example: "Knapsack (items + capacity)", run: (n) => knapsack(n) },
  { id: "coinchange", label: "Coin change (minimum coins)", group: "Dynamic programming", complexity: "O(n·amount)", example: "Coin Change (coins + amount)", run: (n) => coinChange(n) },
  { id: "lcs", label: "Longest common subsequence (LCS)", group: "Dynamic programming", complexity: "O(m·n)", example: "Sequence Alignment", run: (n) => longestCommonSubsequence(n) },
  { id: "editdist", label: "Edit distance (Levenshtein)", group: "Dynamic programming", complexity: "O(m·n)", example: "Sequence Alignment", run: (n) => editDistance(n) },
  { id: "alignment", label: "Sequence alignment (Needleman–Wunsch)", group: "Dynamic programming", complexity: "O(m·n)", example: "Sequence Alignment", run: (n) => sequenceAlignment(n) },
  { id: "optbst", label: "Optimal binary search tree", group: "Dynamic programming", complexity: "O(n³)", example: "Array (unsorted)", run: (n) => optimalBST(n) },
  { id: "floyd", label: "Floyd–Warshall (all-pairs shortest paths)", group: "Dynamic programming", complexity: "O(V³)", example: "Weighted Graph", run: (n, e) => floydWarshall(n, e) },

  // String matching
  { id: "kmp", label: "KMP pattern matching (LPS table)", group: "String matching", complexity: "O(n + m)", example: "String Matching (KMP)", run: (n) => kmpSearch(n) },

  // Greedy
  { id: "interval", label: "Interval scheduling (earliest finish)", group: "Greedy", complexity: "O(n log n)", example: "Intervals (scheduling)", run: (n) => intervalScheduling(n) },
  { id: "huffman", label: "Huffman coding", group: "Greedy", complexity: "O(n log n)", example: "Huffman (symbol frequencies)", run: (n) => huffman(n) },
  { id: "unionfind", label: "Union–Find (rank + path compression)", group: "Greedy", complexity: "O(α(n)) per op", example: "Weighted Graph", run: (n, e) => unionFind(n, e) },

  // Randomized & NP-hard
  { id: "vertexcover", label: "Vertex cover (2-approximation)", group: "Randomized & NP-hard", complexity: "O(E)", example: "Weighted Graph", run: (n, e) => vertexCover(n, e) },
  { id: "maxcut", label: "Max cut (local search)", group: "Randomized & NP-hard", complexity: "O(V·E) per pass", example: "Weighted Graph", run: (n, e) => maxCutLocalSearch(n, e) },
  { id: "karger", label: "Karger min-cut (randomized)", group: "Randomized & NP-hard", complexity: "O(E) per run", example: "Weighted Graph", run: (n, e) => kargerMinCut(n, e) },

  // Hashing & Caching
  { id: "hashtable", label: "Hash table (linear probing)", group: "Hashing & caching", complexity: "O(1) avg per insert", example: "Array (unsorted)", run: (n) => hashTableProbing(n) },
  { id: "bloom", label: "Bloom filter", group: "Hashing & caching", complexity: "O(k) per op", example: "Array (unsorted)", run: (n) => bloomFilter(n) },
  { id: "lru", label: "LRU Cache (capacity 3)", group: "Hashing & caching", complexity: "O(1) per op", example: "Array (unsorted)", run: (n) => lruCache(n) },

  // Structural (tree & DS ops)
  { id: "bstinsert", label: "BST insert (build a tree)", group: "Structural (trees & DS)", complexity: "O(h) per insert", example: "Array (unsorted)", run: (n) => bstInsert(n) },
  { id: "avlinsert", label: "AVL tree insert (auto-balancing)", group: "Structural (trees & DS)", complexity: "O(log n) per insert", example: "Sorted Array (Binary Search)", run: (n) => avlInsert(n) },
  { id: "rotate", label: "Tree rotation (right at root)", group: "Structural (trees & DS)", complexity: "O(1)", example: "Binary Tree", run: (n, e) => treeRotation(n, e) },
  { id: "minheap", label: "Binary min-heap (build & sift-up)", group: "Structural (trees & DS)", complexity: "O(log n) per insert", example: "Array (unsorted)", run: (n) => binaryHeapBuild(n) },
  { id: "trie", label: "Trie (insert words & search)", group: "Structural (trees & DS)", complexity: "O(L) per word", example: "Trie Words (Build & Search)", run: (n) => trieInsertSearch(n) },
  { id: "segtree", label: "Segment tree (build & range sum)", group: "Structural (trees & DS)", complexity: "O(n) / O(log n)", example: "Array (unsorted)", run: (n) => segmentTree(n) },
  { id: "huffmantree", label: "Huffman tree (build & label)", group: "Structural (trees & DS)", complexity: "O(n log n)", example: "Huffman (symbol frequencies)", run: (n) => huffmanTree(n) },
];
