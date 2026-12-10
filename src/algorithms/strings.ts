import type { AlgoStep, DpCell, DpTable, RFNode } from "./types";
import { emptyStep, needInput } from "./helpers";

/** Knuth–Morris–Pratt (KMP) string matching: builds the LPS table, then searches text without backtracking. */
export function kmpSearch(nodes: RFNode[]): AlgoStep[] {
  const empty = emptyStep();
  const textNode = nodes.find((n) => typeof n.data.values.text === "string" && (n.data.values.text as string).length > 0);
  const patNode = nodes.find((n) => typeof n.data.values.pattern === "string" && (n.data.values.pattern as string).length > 0);
  if (!textNode || !patNode) {
    return needInput("Need a node with `text` and a node with `pattern` (try 'String Matching (KMP)')");
  }

  const text = (textNode.data.values.text as string).toUpperCase();
  const pat = (patNode.data.values.pattern as string).toUpperCase();
  const n = text.length;
  const m = pat.length;
  const lps = new Array<number>(m).fill(0);
  const steps: AlgoStep[] = [];

  const mkLpsTable = (caption: string, active?: number, deps: number[] = []): DpTable => ({
    caption,
    cornerLabel: "idx",
    colHeaders: pat.split("").map((ch, idx) => `${idx}:${ch}`),
    rowHeaders: ["LPS"],
    rows: [
      lps.map((v, idx) => ({
        text: String(v),
        state: idx === active ? "active" : deps.includes(idx) ? "dep" : undefined,
      })),
    ],
  });

  const push = (note: string, table: DpTable, frontier: string[] = [], frontierLabel = "") =>
    steps.push({ ...empty, states: {}, note, table, frontier, frontierLabel });

  push(`Phase 1: Build LPS (longest proper prefix-suffix) table for "${pat}"`, mkLpsTable("KMP Failure Function (LPS)"));

  let len = 0;
  let i = 1;
  while (i < m) {
    if (pat[i] === pat[len]) {
      len++;
      lps[i] = len;
      push(`pat[${i}]='${pat[i]}' == pat[${len - 1}] → lps[${i}] = ${len}`, mkLpsTable("Building LPS", i, [len - 1]));
      i++;
    } else if (len !== 0) {
      const prev = len;
      len = lps[len - 1];
      push(`pat[${i}]='${pat[i]}' != pat[${prev}] → fallback len = lps[${prev - 1}] = ${len}`, mkLpsTable("Building LPS", i, [prev - 1]));
    } else {
      lps[i] = 0;
      push(`pat[${i}]='${pat[i]}' != pat[0] → lps[${i}] = 0`, mkLpsTable("Building LPS", i));
      i++;
    }
  }

  // Phase 2: Search text with two-row alignment table
  const colHeaders = text.split("").map((ch, idx) => `${idx}:${ch}`);
  const mkMatchTable = (
    shift: number,
    ti: number,
    pj: number,
    matchedStarts: number[],
    kind: "cmp" | "match" | "mismatch",
  ): DpTable => {
    const tRow: DpCell[] = text.split("").map((ch, idx) => {
      const inFound = matchedStarts.some((s) => idx >= s && idx < s + m);
      return {
        text: ch,
        state: idx === ti ? (kind === "mismatch" ? "pivot" : "active") : inFound ? "path" : undefined,
      };
    });
    const pRow: DpCell[] = text.split("").map((_, idx) => {
      const pIdx = idx - shift;
      if (pIdx < 0 || pIdx >= m) return { text: "" };
      let st: DpCell["state"];
      if (idx === ti) st = kind === "mismatch" ? "pivot" : "active";
      else if (pIdx < pj) st = "dep";
      return { text: pat[pIdx], state: st };
    });
    return {
      caption: `Phase 2: Match "${pat}" in "${text}" (LPS=[${lps.join(",")}])`,
      cornerLabel: "pos",
      colHeaders,
      rowHeaders: ["Text", "Pat"],
      rows: [tRow, pRow],
    };
  };

  let ti = 0;
  let pj = 0;
  const matches: number[] = [];
  push(`Phase 2: Scan text from index 0 (never moving text pointer backward)`, mkMatchTable(0, 0, 0, matches, "cmp"));

  while (ti < n) {
    if (text[ti] === pat[pj]) {
      push(
        `Match text[${ti}]='${text[ti]}' == pat[${pj}]`,
        mkMatchTable(ti - pj, ti, pj, matches, "match"),
        matches.map((s) => `@${s}`),
        "Matches",
      );
      ti++;
      pj++;
      if (pj === m) {
        const start = ti - pj;
        matches.push(start);
        const nextPj = lps[pj - 1];
        push(
          `Pattern found at index ${start}! Shift via lps[${pj - 1}] = ${nextPj}`,
          mkMatchTable(start, ti - 1, pj, matches, "match"),
          matches.map((s) => `@${s}`),
          "Matches",
        );
        pj = nextPj;
      }
    } else if (pj !== 0) {
      const nextPj = lps[pj - 1];
      push(
        `Mismatch text[${ti}]='${text[ti]}' != pat[${pj}]='${pat[pj]}' → jump pat index to lps[${pj - 1}] = ${nextPj}`,
        mkMatchTable(ti - pj, ti, pj, matches, "mismatch"),
        matches.map((s) => `@${s}`),
        "Matches",
      );
      pj = nextPj;
    } else {
      push(
        `Mismatch text[${ti}]='${text[ti]}' != pat[0]='${pat[0]}' → advance text pointer`,
        mkMatchTable(ti, ti, 0, matches, "mismatch"),
        matches.map((s) => `@${s}`),
        "Matches",
      );
      ti++;
    }
  }

  push(
    matches.length ? `KMP complete — found ${matches.length} match(es) at index ${matches.join(", ")}` : "KMP complete — pattern not found",
    mkMatchTable(n, -1, -1, matches, "match"),
    matches.map((s) => `@${s}`),
    "Matches",
  );
  return steps;
}
