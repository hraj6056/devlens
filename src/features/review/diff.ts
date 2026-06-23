export type DiffType = "equal" | "add" | "del";

/** One aligned row of a side-by-side diff. `left` is the original line, `right`
 *  the improved line; either may be absent for pure insertions/deletions. */
export type DiffRow = {
  type: DiffType;
  left?: string;
  leftNo?: number;
  right?: string;
  rightNo?: number;
};

/**
 * Line-based diff via the classic LCS DP. Returns rows aligned for a
 * side-by-side view: equal lines pair up, deletions sit on the left only,
 * insertions on the right only, and a deletion immediately followed by an
 * insertion is merged into a single changed row.
 */
// devlens-disable thread-offload — not on any render path: CodeMirror MergeView diffs in-editor; kept as a tested utility.
export function diffLines(original: string, improved: string): DiffRow[] {
  const a = original.replace(/\r\n/g, "\n").split("\n");
  const b = improved.replace(/\r\n/g, "\n").split("\n");
  const m = a.length;
  const n = b.length;

  // LCS length table.
  const lcs: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      lcs[i][j] = a[i] === b[j] ? lcs[i + 1][j + 1] + 1 : Math.max(lcs[i + 1][j], lcs[i][j + 1]);
    }
  }

  // Walk the table into raw del/add/equal ops.
  const ops: DiffRow[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (a[i] === b[j]) {
      ops.push({ type: "equal", left: a[i], leftNo: i + 1, right: b[j], rightNo: j + 1 });
      i++;
      j++;
    } else if (lcs[i + 1][j] >= lcs[i][j + 1]) {
      ops.push({ type: "del", left: a[i], leftNo: i + 1 });
      i++;
    } else {
      ops.push({ type: "add", right: b[j], rightNo: j + 1 });
      j++;
    }
  }
  while (i < m) ops.push({ type: "del", left: a[i], leftNo: i++ + 1 });
  while (j < n) ops.push({ type: "add", right: b[j], rightNo: j++ + 1 });

  // Merge a del directly followed by an add into one changed row (cleaner alignment).
  const rows: DiffRow[] = [];
  for (let k = 0; k < ops.length; k++) {
    const cur = ops[k];
    const next = ops[k + 1];
    if (cur.type === "del" && next?.type === "add") {
      rows.push({
        type: "del",
        left: cur.left,
        leftNo: cur.leftNo,
        right: next.right,
        rightNo: next.rightNo,
      });
      k++;
    } else {
      rows.push(cur);
    }
  }
  return rows;
}

/** Count of changed (non-equal) rows — for the diff header. */
export function changedCount(rows: DiffRow[]): number {
  return rows.filter((r) => r.type !== "equal").length;
}
