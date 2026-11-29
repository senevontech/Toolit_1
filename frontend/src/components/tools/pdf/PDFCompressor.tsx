"use client";

import { useState } from "react";
import ServerConvertTool, { withSuffix } from "@/components/tools/common/ServerConvertTool";
import PDFTargetSizeCompressor from "./PDFTargetSizeCompressor";

const LEVELS = [
  { id: "low", label: "Light", hint: "Best quality, smaller savings" },
  { id: "recommended", label: "Recommended", hint: "Good quality, good compression" },
  { id: "extreme", label: "Extreme", hint: "Smallest file, lower image quality" },
];

export default function PDFCompressor() {
  const [mode, setMode] = useState<"smart" | "target">("smart");
  const [level, setLevel] = useState("recommended");

  return (
    <div className="space-y-4">
      <div className="tm-segmented" role="group" aria-label="Compression mode">
        <button type="button" aria-pressed={mode === "smart"} onClick={() => setMode("smart")}>
          Smart compression (keeps text)
        </button>
        <button type="button" aria-pressed={mode === "target"} onClick={() => setMode("target")}>
          Exact target size (in browser)
        </button>
      </div>

      {mode === "smart" ? (
        <ServerConvertTool
          title="Compress PDF"
          description="Shrink PDFs by optimising images and fonts. Text stays sharp and selectable."
          endpoint="/converter/pdf-compress"
          accept=".pdf,application/pdf"
          extensions={[".pdf"]}
          actionLabel="Compress PDF"
          outputName={withSuffix("compressed", "pdf")}
          fields={{ level }}
          settings={
            <>
              <span className="tm-label">Compression level</span>
              <div className="tm-segmented" role="group" aria-label="Compression level">
                {LEVELS.map((item) => (
                  <button key={item.id} type="button" aria-pressed={level === item.id} onClick={() => setLevel(item.id)} title={item.hint}>
                    {item.label}
                  </button>
                ))}
              </div>
              <p className="text-xs text-slate-400">{LEVELS.find((item) => item.id === level)?.hint}</p>
            </>
          }
          note="Need the file under an exact size (for example 200 KB for a form upload)? Use “Exact target size”. That mode turns pages into images, so the text will no longer be selectable."
        />
      ) : (
        <PDFTargetSizeCompressor />
      )}
    </div>
  );
}
