"use client";

import { useCallback, useEffect, useState } from "react";
import CopyButton from "@/components/tools/common/CopyButton";
import ToolFrame, { Field } from "@/components/tools/common/ToolFrame";

function uuidV4() {
  return crypto.randomUUID();
}

/** UUID v7: 48-bit unix ms timestamp + random — sortable by creation time. */
function uuidV7() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  const ts = BigInt(Date.now());
  for (let i = 0; i < 6; i += 1) bytes[i] = Number((ts >> BigInt(8 * (5 - i))) & BigInt(0xff));
  bytes[6] = (bytes[6] & 0x0f) | 0x70;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export default function UUIDGenerator() {
  const [version, setVersion] = useState<"v4" | "v7">("v4");
  const [count, setCount] = useState(5);
  const [uppercase, setUppercase] = useState(false);
  const [hyphens, setHyphens] = useState(true);
  const [list, setList] = useState<string[]>([]);

  const generate = useCallback(() => {
    const n = Math.min(1000, Math.max(1, count));
    setList(
      Array.from({ length: n }, () => {
        let id = version === "v4" ? uuidV4() : uuidV7();
        if (!hyphens) id = id.replace(/-/g, "");
        return uppercase ? id.toUpperCase() : id;
      })
    );
  }, [count, hyphens, uppercase, version]);

  useEffect(generate, [generate]);
  const output = list.join("\n");

  return (
    <ToolFrame title="UUID Generator" description="Generate random UUID v4 or time-ordered UUID v7 identifiers in bulk, using your browser's secure random generator.">
      <div className="grid gap-4 md:grid-cols-4">
        <Field label="Version">
          <select className="input" value={version} onChange={(e) => setVersion(e.target.value as "v4" | "v7")}>
            <option value="v4">v4 (random)</option>
            <option value="v7">v7 (time-ordered)</option>
          </select>
        </Field>
        <Field label="How many (max 1000)">
          <input className="input" type="number" min={1} max={1000} value={count} onChange={(e) => setCount(Number(e.target.value) || 1)} />
        </Field>
        <label className="inline-flex items-center gap-2 pt-6 text-sm"><input type="checkbox" checked={uppercase} onChange={(e) => setUppercase(e.target.checked)} /> Uppercase</label>
        <label className="inline-flex items-center gap-2 pt-6 text-sm"><input type="checkbox" checked={hyphens} onChange={(e) => setHyphens(e.target.checked)} /> Hyphens</label>
      </div>
      <div className="flex gap-3">
        <button type="button" className="btn" onClick={generate}>Generate again</button>
        <CopyButton value={output} label="Copy all" />
      </div>
      <textarea className="input tm-mono" rows={Math.min(14, Math.max(4, list.length))} value={output} readOnly />
    </ToolFrame>
  );
}
