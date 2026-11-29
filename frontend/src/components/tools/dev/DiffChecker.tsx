"use client";

import { useMemo, useState } from "react";
import { diffChars, diffLines, diffWords, type Change } from "diff";
import ToolFrame from "@/components/tools/common/ToolFrame";

type Mode = "lines" | "words" | "chars";

export default function DiffChecker() {
  const [left, setLeft] = useState("");
  const [right, setRight] = useState("");
  const [mode, setMode] = useState<Mode>("words");
  const [ignoreCase, setIgnoreCase] = useState(false);

  const changes: Change[] = useMemo(() => {
    if (!left && !right) return [];
    const opts = { ignoreCase };
    if (mode === "lines") return diffLines(left, right); // line diff has no ignoreCase option
    if (mode === "chars") return diffChars(left, right, opts);
    return diffWords(left, right, opts);
  }, [left, right, mode, ignoreCase]);

  const added = changes.filter((c) => c.added).reduce((n, c) => n + (c.count ?? 0), 0);
  const removed = changes.filter((c) => c.removed).reduce((n, c) => n + (c.count ?? 0), 0);
  const identical = changes.length > 0 && !added && !removed;

  return (
    <ToolFrame title="Diff Checker" description="Compare two texts and highlight what was added, removed or changed — by line, word or character.">
      <div className="grid gap-4 lg:grid-cols-2">
        <textarea className="input tm-mono" rows={10} value={left} onChange={(e) => setLeft(e.target.value)} placeholder="Original text" />
        <textarea className="input tm-mono" rows={10} value={right} onChange={(e) => setRight(e.target.value)} placeholder="Changed text" />
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <div className="tm-segmented" role="group" aria-label="Compare by">
          {(["lines", "words", "chars"] as Mode[]).map((m) => (
            <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)}>
              {m === "chars" ? "Characters" : m[0].toUpperCase() + m.slice(1)}
            </button>
          ))}
        </div>
        {mode !== "lines" ? <label className="inline-flex items-center gap-2 text-sm"><input type="checkbox" checked={ignoreCase} onChange={(e) => setIgnoreCase(e.target.checked)} /> Ignore case</label> : null}
        <button type="button" className="btn-ghost btn-sm" onClick={() => { setLeft(right); setRight(left); }}>Swap</button>
      </div>
      {changes.length ? (
        <section className="neu-card p-5">
          <p className="mb-3 text-sm">
            {identical ? (
              <span className="tm-success inline-block">The texts are identical.</span>
            ) : (
              <>
                <span style={{ color: "#22c55e" }}>+{added} added</span> · <span style={{ color: "#ef4444" }}>−{removed} removed</span>
              </>
            )}
          </p>
          <div className="tm-diff tm-mono">
            {changes.map((part, index) =>
              part.added ? <ins key={index}>{part.value}</ins> : part.removed ? <del key={index}>{part.value}</del> : <span key={index}>{part.value}</span>
            )}
          </div>
        </section>
      ) : null}
    </ToolFrame>
  );
}
