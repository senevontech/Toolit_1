"use client";

import { useMemo, useState, type ReactNode } from "react";
import { downloadFile } from "@/lib/downloadUtils";
import CopyButton from "./CopyButton";
import ToolFrame from "./ToolFrame";

type TextToolShellProps = {
  title: string;
  description: string;
  placeholder?: string;
  /** live transform of the input; return { output } or { error } */
  transform: (input: string) => { output: string; error?: string } | { output?: string; error: string };
  controls?: ReactNode;
  outputLabel?: string;
  inputLabel?: string;
  downloadName?: string;
  /** extra content under the output (stats etc.) */
  extra?: (input: string) => ReactNode;
  defaultValue?: string;
  rows?: number;
};

export default function TextToolShell({
  title,
  description,
  placeholder = "Paste or type your text here…",
  transform,
  controls,
  outputLabel = "Result",
  inputLabel = "Input",
  downloadName,
  extra,
  defaultValue = "",
  rows = 10,
}: TextToolShellProps) {
  const [input, setInput] = useState(defaultValue);
  const result = useMemo(() => {
    if (!input) return { output: "" };
    try {
      return transform(input);
    } catch (error) {
      return { error: error instanceof Error ? error.message : String(error) };
    }
  }, [input, transform]);
  const output = result.output ?? "";

  return (
    <ToolFrame title={title} description={description}>
      {controls ? <section className="neu-card p-5">{controls}</section> : null}
      <section className="grid gap-6 lg:grid-cols-2">
        <div className="neu-card p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="font-bold">{inputLabel}</h3>
            <button type="button" className="btn-ghost btn-sm" onClick={() => setInput("")} disabled={!input}>
              Clear
            </button>
          </div>
          <textarea
            className="input tm-mono"
            rows={rows}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={placeholder}
            spellCheck={false}
          />
        </div>
        <div className="neu-card p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="font-bold">{outputLabel}</h3>
            <div className="flex gap-2">
              <CopyButton value={output} />
              {downloadName ? (
                <button
                  type="button"
                  className="btn-ghost btn-sm"
                  disabled={!output}
                  onClick={() => downloadFile(new Blob([output], { type: "text/plain;charset=utf-8" }), downloadName)}
                >
                  Download
                </button>
              ) : null}
            </div>
          </div>
          {result.error ? <p className="tm-error mb-3">{result.error}</p> : null}
          <textarea className="input tm-mono" rows={rows} value={output} readOnly spellCheck={false} />
          {extra ? <div className="mt-4">{extra(input)}</div> : null}
        </div>
      </section>
    </ToolFrame>
  );
}
