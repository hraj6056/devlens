"use client";

import { useEffect, useRef } from "react";
import { javascript } from "@codemirror/lang-javascript";
import { EditorState } from "@codemirror/state";
import { oneDark } from "@codemirror/theme-one-dark";
import { EditorView, keymap, lineNumbers, placeholder as placeholderExt } from "@codemirror/view";
import { defaultKeymap, history, historyKeymap, indentWithTab } from "@codemirror/commands";
import { useTheme } from "next-themes";

const baseTheme = EditorView.theme({
  "&": { fontSize: "12px", backgroundColor: "transparent" },
  ".cm-scroller": { fontFamily: "var(--font-geist-mono), ui-monospace, monospace", lineHeight: "1.6" },
  ".cm-content": { padding: "12px 0" },
  "&.cm-focused": { outline: "none" },
  ".cm-gutters": { backgroundColor: "transparent", border: "none" },
  // Theme-adaptive placeholder that meets contrast (default CM gray fails a11y).
  ".cm-placeholder": { color: "var(--color-muted)" },
});

/** A small, editable CodeMirror 6 editor (TS/JSX) — VS-Code-like input surface. */
export function CodeEditor({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (next: string) => void;
  placeholder?: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);
  const { resolvedTheme } = useTheme();
  const dark = resolvedTheme !== "light";

  // Rebuild the editor when the theme flips (extensions are immutable per state).
  useEffect(() => {
    if (!host.current) return;
    const extensions = [
      lineNumbers(),
      history(),
      keymap.of([...defaultKeymap, ...historyKeymap, indentWithTab]),
      javascript({ jsx: true, typescript: true }),
      EditorView.lineWrapping,
      baseTheme,
      ...(dark ? [oneDark] : []),
      placeholderExt(placeholder ?? ""),
      // The editable .cm-content is a role=textbox — give it an accessible name.
      EditorView.contentAttributes.of({ "aria-label": "Code editor" }),
      EditorView.updateListener.of((u) => {
        if (u.docChanged) onChangeRef.current(u.state.doc.toString());
      }),
    ];
    const v = new EditorView({
      state: EditorState.create({ doc: value, extensions }),
      parent: host.current,
    });
    view.current = v;
    return () => v.destroy();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dark]);

  // Sync external value changes (e.g. "Load sample") without losing cursor on self-edits.
  useEffect(() => {
    const v = view.current;
    if (v && value !== v.state.doc.toString()) {
      v.dispatch({ changes: { from: 0, to: v.state.doc.length, insert: value } });
    }
  }, [value]);

  return (
    <div
      ref={host}
      className="border-line bg-code max-h-[420px] min-h-48 overflow-auto rounded-md border"
      style={{ background: "var(--code-bg)" }}
    />
  );
}
