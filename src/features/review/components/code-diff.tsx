"use client";

import { useEffect, useRef } from "react";
import { javascript } from "@codemirror/lang-javascript";
import { EditorState } from "@codemirror/state";
import { MergeView, unifiedMergeView } from "@codemirror/merge";
import { oneDark } from "@codemirror/theme-one-dark";
import { EditorView, lineNumbers } from "@codemirror/view";
import { useTheme } from "next-themes";

export type DiffMode = "inline" | "split";

const theme = EditorView.theme({
  "&": { fontSize: "12px", backgroundColor: "transparent" },
  ".cm-scroller": { fontFamily: "var(--font-geist-mono), ui-monospace, monospace", lineHeight: "1.6" },
  ".cm-gutters": { backgroundColor: "transparent", border: "none" },
  "&.cm-focused": { outline: "none" },
});

/** Read-only diff of original → improved code. Toggle inline (unified) vs split (side-by-side). */
export function CodeDiff({
  original,
  improved,
  mode,
}: {
  original: string;
  improved: string;
  mode: DiffMode;
}) {
  const host = useRef<HTMLDivElement>(null);
  const { resolvedTheme } = useTheme();
  const dark = resolvedTheme !== "light";

  useEffect(() => {
    if (!host.current) return;
    const common = [
      lineNumbers(),
      javascript({ jsx: true, typescript: true }),
      EditorView.lineWrapping,
      EditorView.editable.of(false),
      theme,
      ...(dark ? [oneDark] : []),
    ];

    if (mode === "split") {
      const mv = new MergeView({
        a: { doc: original, extensions: common },
        b: { doc: improved, extensions: common },
        parent: host.current,
        gutter: true,
        highlightChanges: true,
      });
      return () => mv.destroy();
    }

    // Inline: one editor showing the improved doc with the original as the merge base.
    const view = new EditorView({
      state: EditorState.create({
        doc: improved,
        extensions: [...common, unifiedMergeView({ original, mergeControls: false })],
      }),
      parent: host.current,
    });
    return () => view.destroy();
  }, [original, improved, mode, dark]);

  return (
    <div
      ref={host}
      className="border-line max-h-[520px] overflow-auto rounded-md border [&_.cm-mergeView]:bg-transparent"
      style={{ background: "var(--code-bg)" }}
    />
  );
}
