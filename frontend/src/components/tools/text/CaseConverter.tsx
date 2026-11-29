"use client";

import { useState } from "react";
import CopyButton from "@/components/tools/common/CopyButton";
import ToolFrame from "@/components/tools/common/ToolFrame";

const words = (s: string) =>
  s
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);

const cap = (w: string) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
const SMALL = new Set(["a", "an", "the", "and", "but", "or", "for", "nor", "on", "at", "to", "by", "of", "in", "up", "as"]);

const CASES: Array<{ id: string; label: string; fn: (s: string) => string }> = [
  { id: "upper", label: "UPPERCASE", fn: (s) => s.toUpperCase() },
  { id: "lower", label: "lowercase", fn: (s) => s.toLowerCase() },
  {
    id: "sentence",
    label: "Sentence case",
    fn: (s) => s.toLowerCase().replace(/(^\s*\p{L}|[.!?]\s+\p{L})/gu, (m) => m.toUpperCase()),
  },
  {
    id: "title",
    label: "Title Case",
    fn: (s) =>
      s.toLowerCase().replace(/\p{L}[\p{L}']*/gu, (w: string, offset: number) => (offset > 0 && SMALL.has(w) ? w : cap(w))),
  },
  { id: "capitalized", label: "Capitalize Each Word", fn: (s) => s.replace(/\p{L}[\p{L}']*/gu, cap) },
  {
    id: "alternating",
    label: "aLtErNaTiNg",
    fn: (s) => [...s].map((c, i) => (i % 2 ? c.toUpperCase() : c.toLowerCase())).join(""),
  },
  {
    id: "inverse",
    label: "iNVERSE",
    fn: (s) => [...s].map((c) => (c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase())).join(""),
  },
  { id: "camel", label: "camelCase", fn: (s) => words(s).map((w, i) => (i ? cap(w) : w.toLowerCase())).join("") },
  { id: "pascal", label: "PascalCase", fn: (s) => words(s).map(cap).join("") },
  { id: "snake", label: "snake_case", fn: (s) => words(s).map((w) => w.toLowerCase()).join("_") },
  { id: "kebab", label: "kebab-case", fn: (s) => words(s).map((w) => w.toLowerCase()).join("-") },
  { id: "constant", label: "CONSTANT_CASE", fn: (s) => words(s).map((w) => w.toUpperCase()).join("_") },
];

export default function CaseConverter() {
  const [text, setText] = useState("");

  return (
    <ToolFrame
      title="Case Converter"
      description="Convert text to UPPERCASE, lowercase, Title Case, Sentence case, camelCase, snake_case and more."
    >
      <textarea
        className="input"
        rows={8}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Type or paste text to convert…"
      />
      <div className="tm-chip-row">
        {CASES.map((c) => (
          <button key={c.id} type="button" className="btn-outline btn-sm" disabled={!text} onClick={() => setText(c.fn(text))}>
            {c.label}
          </button>
        ))}
      </div>
      <div className="flex justify-end">
        <CopyButton value={text} label="Copy text" />
      </div>
    </ToolFrame>
  );
}
