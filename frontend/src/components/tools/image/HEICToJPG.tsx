"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import FileDropZone, { formatBytes } from "@/components/tools/common/FileDropZone";
import ToolFrame, { Field } from "@/components/tools/common/ToolFrame";
import { downloadAllFiles } from "@/lib/downloadUtils";

type Item = { name: string; status: "pending" | "done" | "error"; output?: File; error?: string };

export default function HEICToJPG() {
  const [items, setItems] = useState<Item[]>([]);
  const [format, setFormat] = useState<"image/jpeg" | "image/png">("image/jpeg");
  const [quality, setQuality] = useState(0.9);
  const [busy, setBusy] = useState(false);

  const convert = async (files: File[]) => {
    setBusy(true);
    setItems(files.map((f) => ({ name: f.name, status: "pending" })));
    const { default: heic2any } = await import("heic2any");
    const outputs: File[] = [];
    for (let i = 0; i < files.length; i += 1) {
      const file = files[i];
      try {
        const result = await heic2any({ blob: file, toType: format, quality });
        const blob = Array.isArray(result) ? result[0] : result;
        const ext = format === "image/png" ? "png" : "jpg";
        const out = new File([blob], file.name.replace(/\.(heic|heif)$/i, "") + `.${ext}`, { type: format });
        outputs.push(out);
        setItems((list) => list.map((it, j) => (j === i ? { ...it, status: "done", output: out } : it)));
      } catch {
        setItems((list) => list.map((it, j) => (j === i ? { ...it, status: "error", error: "Not a valid HEIC/HEIF image" } : it)));
      }
    }
    setBusy(false);
    if (outputs.length) downloadAllFiles(outputs);
  };

  return (
    <ToolFrame title="HEIC to JPG Converter" description="Convert iPhone HEIC / HEIF photos to JPG or PNG so they open on Windows, Android and any website. Convert many at once.">
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Convert to">
          <select className="input" value={format} onChange={(e) => setFormat(e.target.value as typeof format)} disabled={busy}>
            <option value="image/jpeg">JPG</option>
            <option value="image/png">PNG</option>
          </select>
        </Field>
        {format === "image/jpeg" ? (
          <Field label={`Quality: ${Math.round(quality * 100)}%`}>
            <input type="range" min={0.5} max={1} step={0.05} value={quality} onChange={(e) => setQuality(Number(e.target.value))} className="w-full" disabled={busy} />
          </Field>
        ) : null}
      </div>
      {!busy ? <FileDropZone accept=".heic,.heif,image/heic,image/heif" multiple onFiles={convert} hint="Select one or more .heic files — multiple results download as a ZIP" /> : null}
      {items.length ? (
        <ul className="space-y-2">
          {items.map((it) => (
            <li key={it.name} className="tm-file-row text-sm">
              <span className="min-w-0 flex-1 truncate">{it.name}</span>
              {it.status === "pending" ? <Loader2 size={16} className="animate-spin" /> : null}
              {it.status === "done" && it.output ? <span className="text-green-500">✓ {formatBytes(it.output.size)}</span> : null}
              {it.status === "error" ? <span className="text-red-400">{it.error}</span> : null}
            </li>
          ))}
        </ul>
      ) : null}
    </ToolFrame>
  );
}
