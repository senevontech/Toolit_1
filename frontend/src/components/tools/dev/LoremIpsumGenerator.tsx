"use client";

import { useMemo, useState } from "react";
import CopyButton from "@/components/tools/common/CopyButton";
import ToolFrame, { Field } from "@/components/tools/common/ToolFrame";

const WORDS = (
  "lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua " +
  "enim ad minim veniam quis nostrud exercitation ullamco laboris nisi aliquip ex ea commodo consequat duis aute irure in " +
  "reprehenderit voluptate velit esse cillum fugiat nulla pariatur excepteur sint occaecat cupidatat non proident sunt culpa " +
  "qui officia deserunt mollit anim id est laborum pellentesque habitant morbi tristique senectus netus malesuada fames ac turpis " +
  "egestas integer feugiat scelerisque varius vitae purus faucibus ornare suspendisse sapien nec sagittis aliquam"
).split(" ");

function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

function generate(kind: "paragraphs" | "sentences" | "words", count: number, startWithLorem: boolean, seed: number) {
  const rand = seeded(seed);
  const word = () => WORDS[Math.floor(rand() * WORDS.length)];
  const sentence = () => {
    const n = 8 + Math.floor(rand() * 10);
    const w = Array.from({ length: n }, word);
    if (rand() > 0.6) w[Math.floor(n / 2)] += ",";
    const s = w.join(" ");
    return s[0].toUpperCase() + s.slice(1) + ".";
  };
  const paragraph = () => Array.from({ length: 4 + Math.floor(rand() * 4) }, sentence).join(" ");
  let text: string;
  if (kind === "words") text = Array.from({ length: count }, word).join(" ");
  else if (kind === "sentences") text = Array.from({ length: count }, sentence).join(" ");
  else text = Array.from({ length: count }, paragraph).join("\n\n");
  if (startWithLorem) {
    if (kind === "words") {
      const prefix = "Lorem ipsum dolor sit amet consectetur adipiscing elit".split(" ");
      text = [...prefix, ...text.split(" ")].slice(0, count).join(" ");
    } else {
      text = `Lorem ipsum dolor sit amet, consectetur adipiscing elit. ${text}`;
    }
  }
  return text;
}

export default function LoremIpsumGenerator() {
  const [kind, setKind] = useState<"paragraphs" | "sentences" | "words">("paragraphs");
  const [count, setCount] = useState(3);
  const [startWithLorem, setStartWithLorem] = useState(true);
  const [html, setHtml] = useState(false);
  const [seed, setSeed] = useState(42);

  const text = useMemo(() => generate(kind, Math.min(200, Math.max(1, count)), startWithLorem, seed), [kind, count, startWithLorem, seed]);
  const output = html && kind === "paragraphs" ? text.split("\n\n").map((p) => `<p>${p}</p>`).join("\n") : text;

  return (
    <ToolFrame title="Lorem Ipsum Generator" description="Generate placeholder text by paragraphs, sentences or words for mockups and layouts.">
      <div className="grid gap-4 md:grid-cols-3">
        <Field label="Generate">
          <select className="input" value={kind} onChange={(e) => setKind(e.target.value as typeof kind)}>
            <option value="paragraphs">Paragraphs</option>
            <option value="sentences">Sentences</option>
            <option value="words">Words</option>
          </select>
        </Field>
        <Field label="Amount">
          <input className="input" type="number" min={1} max={200} value={count} onChange={(e) => setCount(Number(e.target.value) || 1)} />
        </Field>
        <div className="flex flex-col justify-end gap-2 text-sm">
          <label className="inline-flex items-center gap-2"><input type="checkbox" checked={startWithLorem} onChange={(e) => setStartWithLorem(e.target.checked)} /> Start with “Lorem ipsum…”</label>
          <label className="inline-flex items-center gap-2"><input type="checkbox" checked={html} onChange={(e) => setHtml(e.target.checked)} disabled={kind !== "paragraphs"} /> Wrap in &lt;p&gt; tags</label>
        </div>
      </div>
      <div className="flex gap-3">
        <button type="button" className="btn" onClick={() => setSeed(Math.floor(Math.random() * 1e9))}>Regenerate</button>
        <CopyButton value={output} />
      </div>
      <textarea className="input" rows={12} value={output} readOnly />
    </ToolFrame>
  );
}
