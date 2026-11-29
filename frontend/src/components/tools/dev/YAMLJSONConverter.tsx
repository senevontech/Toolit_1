"use client";

import { useState } from "react";
import { dump, load } from "js-yaml";
import TextToolShell from "@/components/tools/common/TextToolShell";

export default function YAMLJSONConverter() {
  const [direction, setDirection] = useState<"yaml-json" | "json-yaml">("yaml-json");
  const [indent, setIndent] = useState(2);

  return (
    <TextToolShell
      key={direction}
      title="YAML ↔ JSON Converter"
      description="Convert YAML config files to JSON and JSON back to YAML — handy for Kubernetes, Docker Compose and CI files."
      placeholder={direction === "yaml-json" ? "name: toolmitra\nversion: 1\ntags:\n  - pdf\n  - image" : '{"name":"toolmitra","tags":["pdf"]}'}
      inputLabel={direction === "yaml-json" ? "YAML" : "JSON"}
      outputLabel={direction === "yaml-json" ? "JSON" : "YAML"}
      downloadName={direction === "yaml-json" ? "data.json" : "data.yaml"}
      controls={
        <div className="flex flex-wrap items-center gap-4 text-sm">
          <div className="tm-segmented" role="group">
            <button type="button" aria-pressed={direction === "yaml-json"} onClick={() => setDirection("yaml-json")}>YAML → JSON</button>
            <button type="button" aria-pressed={direction === "json-yaml"} onClick={() => setDirection("json-yaml")}>JSON → YAML</button>
          </div>
          <label className="inline-flex items-center gap-2">
            Indent
            <select className="input !w-auto !py-1.5" value={indent} onChange={(e) => setIndent(Number(e.target.value))}>
              <option value={2}>2 spaces</option>
              <option value={4}>4 spaces</option>
            </select>
          </label>
        </div>
      }
      transform={(input) => {
        try {
          if (direction === "yaml-json") return { output: JSON.stringify(load(input), null, indent) };
          return { output: dump(JSON.parse(input), { indent, lineWidth: 120, noRefs: true }) };
        } catch (error) {
          return { error: (error as Error).message.split("\n")[0] };
        }
      }}
    />
  );
}
