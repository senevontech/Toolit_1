"use client";

import { useState } from "react";
import TextToolShell from "@/components/tools/common/TextToolShell";

export default function RemoveDuplicateLines() {
  const [ignoreCase, setIgnoreCase] = useState(false);
  const [trim, setTrim] = useState(true);
  const [removeEmpty, setRemoveEmpty] = useState(true);
  const [sort, setSort] = useState<"none" | "asc" | "desc">("none");

  return (
    <TextToolShell
      title="Remove Duplicate Lines"
      description="Delete repeated lines from a list, with options to ignore case, trim spaces, drop empty lines and sort the result."
      placeholder={"apple\nbanana\napple\nCherry"}
      downloadName="unique-lines.txt"
      controls={
        <div className="flex flex-wrap items-center gap-4 text-sm">
          <label className="inline-flex items-center gap-2">
            <input type="checkbox" checked={ignoreCase} onChange={(e) => setIgnoreCase(e.target.checked)} /> Ignore case
          </label>
          <label className="inline-flex items-center gap-2">
            <input type="checkbox" checked={trim} onChange={(e) => setTrim(e.target.checked)} /> Trim spaces
          </label>
          <label className="inline-flex items-center gap-2">
            <input type="checkbox" checked={removeEmpty} onChange={(e) => setRemoveEmpty(e.target.checked)} /> Remove empty lines
          </label>
          <label className="inline-flex items-center gap-2">
            Sort
            <select className="input !w-auto !py-1.5" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}>
              <option value="none">Keep order</option>
              <option value="asc">A → Z</option>
              <option value="desc">Z → A</option>
            </select>
          </label>
        </div>
      }
      transform={(input) => {
        const seen = new Set<string>();
        const out: string[] = [];
        for (const raw of input.split(/\r?\n/)) {
          const line = trim ? raw.trim() : raw;
          if (removeEmpty && !line) continue;
          const key = ignoreCase ? line.toLowerCase() : line;
          if (seen.has(key)) continue;
          seen.add(key);
          out.push(line);
        }
        if (sort !== "none") {
          out.sort((a, b) => a.localeCompare(b, undefined, { sensitivity: ignoreCase ? "base" : "variant" }));
          if (sort === "desc") out.reverse();
        }
        return { output: out.join("\n") };
      }}
      extra={(input) => {
        const total = input.split(/\r?\n/).length;
        return <p className="text-xs text-slate-400">{total} lines in input</p>;
      }}
    />
  );
}
