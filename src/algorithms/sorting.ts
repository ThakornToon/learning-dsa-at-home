import type { AlgoStep, DpTable, NodeVizState, RFNode } from "./types";
import { arrayFrom, emptyStep, needInput, rangeSet, sortSnapper } from "./helpers";

function lomutoPartition(
  a: number[],
  lo: number,
  hi: number,
  snap: ReturnType<typeof sortSnapper>,
  steps: AlgoStep[],
  marked: Set<number>,
): number {
  const pivot = a[hi];
  steps.push(snap(a, `Partition positions ${lo}..${hi} around pivot ${pivot}`, [hi], marked));
  let i = lo;
  for (let j = lo; j < hi; j++) {
    steps.push(snap(a, `Compare ${a[j]} with pivot ${pivot}`, [j, hi], marked));
    if (a[j] < pivot) {
      if (i !== j) {
        [a[i], a[j]] = [a[j], a[i]];
        steps.push(snap(a, `${a[i]} < ${pivot} — move into the left part`, [i, j], marked));
      }
      i++;
    }
  }
  [a[i], a[hi]] = [a[hi], a[i]];
  return i;
}

export function bubbleSort(nodes: RFNode[]): AlgoStep[] {
  const { ids, vals } = arrayFrom(nodes);
  const snap = sortSnapper(ids);
  const a = vals.slice();
  const n = a.length;
  if (n < 2) return needInput("Need at least two numeric nodes");
  const steps = [snap(a, "Start bubble sort", [], new Set())];
  for (let i = 0; i < n - 1; i++) {
    const sorted = rangeSet(n - i, n);
    for (let j = 0; j < n - 1 - i; j++) {
      steps.push(snap(a, `Compare ${a[j]} and ${a[j + 1]}`, [j, j + 1], sorted));
      if (a[j] > a[j + 1]) {
        [a[j], a[j + 1]] = [a[j + 1], a[j]];
        steps.push(snap(a, `${a[j + 1]} > ${a[j]} — swap`, [j, j + 1], sorted));
      }
    }
  }
  steps.push(snap(a, "Sorted", [], rangeSet(0, n)));
  return steps;
}

export function mergeSort(nodes: RFNode[]): AlgoStep[] {
  const { ids, vals } = arrayFrom(nodes);
  const snap = sortSnapper(ids);
  const a = vals.slice();
  const n = a.length;
  if (n < 2) return needInput("Need at least two numeric nodes");
  const steps = [snap(a, "Start merge sort (divide, then merge sorted halves)", [], new Set())];
  const sortRange = (lo: number, hi: number) => {
    if (hi - lo < 2) return;
    const mid = (lo + hi) >> 1;
    sortRange(lo, mid);
    sortRange(mid, hi);
    steps.push(snap(a, `Merge [${a.slice(lo, mid).join(", ")}] and [${a.slice(mid, hi).join(", ")}]`, [], new Set()));
    const merged: number[] = [];
    let i = lo;
    let j = mid;
    while (i < mid && j < hi) {
      steps.push(snap(a, `Compare ${a[i]} and ${a[j]}`, [i, j], new Set()));
      if (a[i] <= a[j]) merged.push(a[i++]);
      else merged.push(a[j++]);
    }
    while (i < mid) merged.push(a[i++]);
    while (j < hi) merged.push(a[j++]);
    for (let k = 0; k < merged.length; k++) a[lo + k] = merged[k];
    steps.push(snap(a, `Merged → [${merged.join(", ")}]`, [], rangeSet(lo, hi)));
  };
  sortRange(0, n);
  steps.push(snap(a, "Sorted", [], rangeSet(0, n)));
  return steps;
}

export function quickSort(nodes: RFNode[]): AlgoStep[] {
  const { ids, vals } = arrayFrom(nodes);
  const snap = sortSnapper(ids);
  const a = vals.slice();
  const n = a.length;
  if (n < 2) return needInput("Need at least two numeric nodes");
  const done = new Set<number>();
  const steps = [snap(a, "Start quicksort (Lomuto partition, last element as pivot)", [], done)];
  const qsort = (lo: number, hi: number) => {
    if (lo > hi) return;
    if (lo === hi) {
      done.add(lo);
      return;
    }
    const i = lomutoPartition(a, lo, hi, snap, steps, done);
    done.add(i);
    steps.push(snap(a, `Place pivot ${a[i]} at its final position ${i}`, [i], done));
    qsort(lo, i - 1);
    qsort(i + 1, hi);
  };
  qsort(0, n - 1);
  steps.push(snap(a, "Sorted", [], rangeSet(0, n)));
  return steps;
}

export function heapSort(nodes: RFNode[]): AlgoStep[] {
  const { ids, vals } = arrayFrom(nodes);
  const snap = sortSnapper(ids);
  const a = vals.slice();
  const n = a.length;
  if (n < 2) return needInput("Need at least two numeric nodes");
  const steps = [snap(a, "Start heapsort — build a max-heap over the array", [], new Set())];
  const siftDown = (start: number, end: number, sorted: Set<number>) => {
    let root = start;
    for (;;) {
      let child = 2 * root + 1;
      if (child >= end) break;
      if (child + 1 < end && a[child + 1] > a[child]) child++;
      steps.push(snap(a, `Sift down: compare ${a[root]} with larger child ${a[child]}`, [root, child], sorted));
      if (a[root] < a[child]) {
        [a[root], a[child]] = [a[child], a[root]];
        steps.push(snap(a, `Swap ${a[child]} up`, [root, child], sorted));
        root = child;
      } else break;
    }
  };
  for (let i = (n >> 1) - 1; i >= 0; i--) siftDown(i, n, new Set());
  steps.push(snap(a, "Max-heap built — the maximum is now at the front", [], new Set()));
  const sorted = new Set<number>();
  for (let end = n - 1; end > 0; end--) {
    [a[0], a[end]] = [a[end], a[0]];
    sorted.add(end);
    steps.push(snap(a, `Move max ${a[end]} to the sorted tail, then re-heapify`, [0, end], sorted));
    siftDown(0, end, sorted);
  }
  sorted.add(0);
  steps.push(snap(a, "Sorted", [], rangeSet(0, n)));
  return steps;
}

export function selectionSort(nodes: RFNode[]): AlgoStep[] {
  const { ids, vals } = arrayFrom(nodes);
  const snap = sortSnapper(ids);
  const a = vals.slice();
  const n = a.length;
  if (n < 2) return needInput("Need at least two numeric nodes");
  const steps = [snap(a, "Start selection sort", [], new Set())];
  for (let i = 0; i < n - 1; i++) {
    const sorted = rangeSet(0, i);
    let min = i;
    for (let j = i + 1; j < n; j++) {
      steps.push(snap(a, `Find min: compare ${a[j]} with ${a[min]}`, [min, j], sorted));
      if (a[j] < a[min]) min = j;
    }
    if (min !== i) {
      [a[i], a[min]] = [a[min], a[i]];
      steps.push(snap(a, `Place ${a[i]} at position ${i}`, [i, min], sorted));
    }
  }
  steps.push(snap(a, "Sorted", [], rangeSet(0, n)));
  return steps;
}

export function insertionSort(nodes: RFNode[]): AlgoStep[] {
  const { ids, vals } = arrayFrom(nodes);
  const snap = sortSnapper(ids);
  const a = vals.slice();
  const n = a.length;
  if (n < 2) return needInput("Need at least two numeric nodes");
  const steps = [snap(a, "Start insertion sort", [], new Set([0]))];
  for (let i = 1; i < n; i++) {
    const key = a[i];
    let j = i - 1;
    steps.push(snap(a, `Insert ${key} into the sorted prefix`, [i], rangeSet(0, i)));
    while (j >= 0 && a[j] > key) {
      a[j + 1] = a[j];
      steps.push(snap(a, `${a[j + 1]} > ${key} — shift right`, [j, j + 1], rangeSet(0, i + 1)));
      j--;
    }
    a[j + 1] = key;
    steps.push(snap(a, `Place ${key}`, [j + 1], rangeSet(0, i + 1)));
  }
  steps.push(snap(a, "Sorted", [], rangeSet(0, n)));
  return steps;
}

/** Counting sort for small non-negative integers, showing the frequency + prefix-sum table. */
export function countingSort(nodes: RFNode[]): AlgoStep[] {
  const { ids, vals } = arrayFrom(nodes);
  const n = ids.length;
  if (n < 2) return needInput("Need at least two numeric nodes");
  if (vals.some((v) => !Number.isInteger(v) || v < 0 || v > 20)) {
    return needInput("Counting sort works on non-negative integers 0..20 (try the Array example)");
  }

  const maxV = Math.max(...vals);
  const count = new Array<number>(maxV + 1).fill(0);
  const a = vals.slice();
  const out = new Array<number>(n).fill(0);
  const steps: AlgoStep[] = [];
  const colHeaders = Array.from({ length: maxV + 1 }, (_, i) => String(i));

  const mkTable = (caption: string, activeKey?: number): DpTable => ({
    caption,
    cornerLabel: "val",
    colHeaders,
    rowHeaders: ["count"],
    rows: [count.map((c, idx) => ({ text: String(c), state: idx === activeKey ? "active" : undefined }))],
  });

  const snapArr = (
    arr: number[],
    note: string,
    activeIdx: number[],
    doneIdx: Set<number>,
    table: DpTable,
  ): AlgoStep => {
    const states: Record<string, NodeVizState> = {};
    const valueOverrides: Record<string, string> = {};
    ids.forEach((id, i) => {
      valueOverrides[id] = String(arr[i]);
      if (doneIdx.has(i)) states[id] = "visited";
      else if (activeIdx.includes(i)) states[id] = "current";
      else states[id] = "unvisited";
    });
    return { ...emptyStep(), states, valueOverrides, note, table };
  };

  steps.push(snapArr(a, `Counting sort: keys range from 0 to ${maxV}`, [], new Set(), mkTable("Initialize count array to 0")));

  for (let i = 0; i < n; i++) {
    count[a[i]]++;
    steps.push(snapArr(a, `Count occurrence of ${a[i]} → count[${a[i]}] = ${count[a[i]]}`, [i], new Set(), mkTable("1. Count frequencies", a[i])));
  }

  for (let v = 1; v <= maxV; v++) {
    count[v] += count[v - 1];
    steps.push(snapArr(a, `Prefix sum: count[${v}] += count[${v - 1}] = ${count[v]}`, [], new Set(), mkTable("2. Cumulative prefix sums", v)));
  }

  const placed = new Set<number>();
  for (let i = n - 1; i >= 0; i--) {
    const v = a[i];
    const pos = --count[v];
    out[pos] = v;
    placed.add(pos);
    const merged = a.map((orig, idx) => (placed.has(idx) ? out[idx] : orig));
    steps.push(snapArr(merged, `Place ${v} at sorted index ${pos}`, [pos], placed, mkTable("3. Place elements stably (right → left)", v)));
  }

  steps.push(snapArr(out, "Counting sort complete!", [], rangeSet(0, n), mkTable("Sorted")));
  return steps;
}

/** LSD Radix Sort (base 10), displaying buckets 0..9 in a table per digit pass. */
export function radixSort(nodes: RFNode[]): AlgoStep[] {
  const { ids, vals } = arrayFrom(nodes);
  const n = ids.length;
  if (n < 2) return needInput("Need at least two numeric nodes");
  if (vals.some((v) => !Number.isInteger(v) || v < 0)) {
    return needInput("Radix sort requires non-negative integers");
  }

  let a = vals.slice();
  const maxV = Math.max(...a);
  const steps: AlgoStep[] = [];
  const colHeaders = Array.from({ length: 10 }, (_, d) => String(d));

  const mkBuckets = (caption: string, buckets: number[][], activeDigit?: number): DpTable => ({
    caption,
    cornerLabel: "digit",
    colHeaders,
    rowHeaders: ["bucket"],
    rows: [
      buckets.map((b, d) => ({
        text: b.length ? b.join(",") : "·",
        state: d === activeDigit ? "active" : undefined,
      })),
    ],
  });

  const push = (arr: number[], note: string, active: number[], done: Set<number>, table: DpTable) => {
    const states: Record<string, NodeVizState> = {};
    const valueOverrides: Record<string, string> = {};
    ids.forEach((id, i) => {
      valueOverrides[id] = String(arr[i]);
      if (done.has(i)) states[id] = "visited";
      else if (active.includes(i)) states[id] = "current";
      else states[id] = "unvisited";
    });
    steps.push({ ...emptyStep(), states, valueOverrides, note, table });
  };

  push(a, "LSD Radix Sort (base 10) — sort digit by digit from least to most significant", [], new Set(), mkBuckets("Initial array", Array.from({ length: 10 }, () => [])));

  for (let exp = 1; Math.floor(maxV / exp) > 0 || exp === 1; exp *= 10) {
    const buckets: number[][] = Array.from({ length: 10 }, () => []);
    for (let i = 0; i < n; i++) {
      const digit = Math.floor(a[i] / exp) % 10;
      buckets[digit].push(a[i]);
      push(a, `exp=${exp}: ${a[i]} has digit ${digit} → bucket ${digit}`, [i], new Set(), mkBuckets(`Pass exp=${exp} (10^${Math.round(Math.log10(exp))})`, buckets, digit));
    }
    a = buckets.flat();
    push(a, `Collect buckets 0..9 → [${a.join(", ")}]`, [], new Set(), mkBuckets(`After pass exp=${exp}`, buckets));
    if (Math.floor(maxV / (exp * 10)) === 0) break;
  }

  push(a, "Radix sort complete!", [], rangeSet(0, n), mkBuckets("Sorted", Array.from({ length: 10 }, () => [])));
  return steps;
}

/** Binary search on a sorted numeric row (pick target node by clicking it first; defaults to ~70% element). */
export function binarySearch(nodes: RFNode[], startId?: string): AlgoStep[] {
  const { ids, vals } = arrayFrom(nodes);
  const n = ids.length;
  if (n < 2) return needInput("Need at least two numeric nodes (try Sorted Array)");

  // Check if sorted ascending
  for (let i = 1; i < n; i++) {
    if (vals[i] < vals[i - 1]) {
      return needInput("Binary search requires a sorted array (load 'Sorted Array (Binary Search)' or sort first)");
    }
  }

  const pickIdx = startId && ids.indexOf(startId) > 0 ? ids.indexOf(startId) : Math.floor((n * 3) / 4);
  const target = vals[pickIdx];
  const steps: AlgoStep[] = [];

  const snap = (lo: number, hi: number, mid: number | null, found: number | null, note: string): AlgoStep => {
    const states: Record<string, NodeVizState> = {};
    const badges: Record<string, string> = {};
    for (let i = 0; i < n; i++) {
      if (i === found) states[ids[i]] = "visited";
      else if (i === mid) states[ids[i]] = "current";
      else if (i >= lo && i <= hi) states[ids[i]] = "frontier";
      else states[ids[i]] = "unvisited";

      const tags: string[] = [];
      if (i === lo) tags.push("L");
      if (i === mid) tags.push("M");
      if (i === hi) tags.push("R");
      if (tags.length) badges[ids[i]] = tags.join("/");
    }
    return { ...emptyStep(), states, badges, note, frontier: [`target=${target}`, `range=[${lo}..${hi}]`], frontierLabel: "Search" };
  };

  let lo = 0;
  let hi = n - 1;
  steps.push(snap(lo, hi, null, null, `Binary search for ${target} (select any cell first to pick a different target)`));

  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    steps.push(snap(lo, hi, mid, null, `Check mid=${mid} (value ${vals[mid]}) vs target ${target}`));
    if (vals[mid] === target) {
      steps.push(snap(lo, hi, mid, mid, `Found ${target} at index ${mid}!`));
      return steps;
    }
    if (vals[mid] < target) {
      lo = mid + 1;
      steps.push(snap(lo, hi, null, null, `${vals[mid]} < ${target} → discard left half, L = ${lo}`));
    } else {
      hi = mid - 1;
      steps.push(snap(lo, hi, null, null, `${vals[mid]} > ${target} → discard right half, R = ${hi}`));
    }
  }
  steps.push(snap(lo, hi, null, null, `${target} not found`));
  return steps;
}

function ordinal(k: number): string {
  const s = ["th", "st", "nd", "rd"];
  const v = k % 100;
  return k + (s[(v - 20) % 10] ?? s[v] ?? s[0]);
}

export function quickSelect(nodes: RFNode[], startId?: string): AlgoStep[] {
  const { ids, vals } = arrayFrom(nodes);
  const snap = sortSnapper(ids);
  const a = vals.slice();
  const n = a.length;
  if (n < 1) return needInput("Need at least one numeric node");
  let k = startId ? ids.indexOf(startId) + 1 : 0;
  if (k < 1) k = Math.ceil(n / 2);
  const decided = new Set<number>();
  const steps = [snap(a, `Quickselect — find the ${ordinal(k)} smallest (rank ${k})`, [], decided)];
  let lo = 0;
  let hi = n - 1;
  const target = k - 1;
  while (lo <= hi) {
    if (lo === hi) {
      steps.push(snap(a, `Window has one element: ${a[lo]} is the ${ordinal(k)} smallest`, [lo], decided));
      break;
    }
    const i = lomutoPartition(a, lo, hi, snap, steps, decided);
    steps.push(snap(a, `Pivot ${a[i]} lands at position ${i}`, [i], decided));
    if (i === target) {
      steps.push(snap(a, `Position ${i} = rank ${k} — answer is ${a[i]}`, [i], decided));
      break;
    } else if (target < i) {
      for (let e = i; e <= hi; e++) decided.add(e);
      hi = i - 1;
      steps.push(snap(a, `Rank ${k} is to the left — discard the right part`, [], decided));
    } else {
      for (let e = lo; e <= i; e++) decided.add(e);
      lo = i + 1;
      steps.push(snap(a, `Rank ${k} is to the right — discard the left part`, [], decided));
    }
  }
  return steps;
}

export function countingInversions(nodes: RFNode[]): AlgoStep[] {
  const { ids, vals } = arrayFrom(nodes);
  const snap = sortSnapper(ids);
  const a = vals.slice();
  const n = a.length;
  if (n < 2) return needInput("Need at least two numeric nodes");
  let count = 0;
  const steps = [snap(a, "Count inversions (pairs out of order) while merge-sorting", [], new Set())];
  const rec = (lo: number, hi: number) => {
    if (hi - lo < 2) return;
    const mid = (lo + hi) >> 1;
    rec(lo, mid);
    rec(mid, hi);
    const merged: number[] = [];
    let i = lo;
    let j = mid;
    while (i < mid && j < hi) {
      steps.push(snap(a, `Compare left ${a[i]} and right ${a[j]}`, [i, j], new Set()));
      if (a[i] <= a[j]) {
        merged.push(a[i++]);
      } else {
        const inv = mid - i;
        count += inv;
        steps.push(snap(a, `${a[j]} < ${a[i]} → +${inv} split inversion${inv === 1 ? "" : "s"} (total ${count})`, [i, j], new Set()));
        merged.push(a[j++]);
      }
    }
    while (i < mid) merged.push(a[i++]);
    while (j < hi) merged.push(a[j++]);
    for (let k = 0; k < merged.length; k++) a[lo + k] = merged[k];
    steps.push(snap(a, `Merged → [${a.slice(lo, hi).join(", ")}]`, [], rangeSet(lo, hi)));
  };
  rec(0, n);
  steps.push(snap(a, `Done — ${count} inversion${count === 1 ? "" : "s"} in total`, [], rangeSet(0, n)));
  return steps;
}
