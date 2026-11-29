"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import FileDropZone, { formatBytes } from "@/components/tools/common/FileDropZone";
import ToolFrame, { Field } from "@/components/tools/common/ToolFrame";
import { downloadFile } from "@/lib/downloadUtils";
import { useObjectUrl } from "@/lib/useObjectUrl";
import { createCanvas, loadImageFile, renameWithSuffix } from "@/lib/imageProcessing";

type Preset = { id: string; label: string; minKb: number; maxKb: number; width?: number; height?: number };

/* Typical requirements from recent notifications — always confirm in the official notice. */
export const EXAM_PRESETS: Preset[] = [
  { id: "ssc-photo", label: "SSC – Photo (20–50 KB)", minKb: 20, maxKb: 50 },
  { id: "ssc-sign", label: "SSC – Signature (10–20 KB)", minKb: 10, maxKb: 20 },
  { id: "ibps-photo", label: "IBPS / SBI – Photo 200×230 (20–50 KB)", minKb: 20, maxKb: 50, width: 200, height: 230 },
  { id: "ibps-sign", label: "IBPS / SBI – Signature 140×60 (10–20 KB)", minKb: 10, maxKb: 20, width: 140, height: 60 },
  { id: "ibps-thumb", label: "IBPS – Left thumb 240×240 (20–50 KB)", minKb: 20, maxKb: 50, width: 240, height: 240 },
  { id: "upsc-photo", label: "UPSC – Photo (20–300 KB)", minKb: 20, maxKb: 300 },
  { id: "upsc-sign", label: "UPSC – Signature (20–100 KB)", minKb: 20, maxKb: 100 },
  { id: "nta-photo", label: "NTA (NEET / JEE / CUET) – Photo (10–200 KB)", minKb: 10, maxKb: 200 },
  { id: "nta-sign", label: "NTA (NEET / JEE / CUET) – Signature (4–30 KB)", minKb: 4, maxKb: 30 },
];

async function encode(canvas: HTMLCanvasElement, type: string, quality: number) {
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Export failed"))), type, quality)
  );
}

/** Finds the highest-quality JPEG whose size is <= maxBytes, shrinking dimensions if needed. */
async function compressToRange(img: HTMLImageElement, maxBytes: number, minBytes: number, width?: number, height?: number) {
  let w = width ?? img.width;
  let h = height ?? img.height;
  for (let attempt = 0; attempt < 12; attempt += 1) {
    const { canvas, context } = createCanvas(Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.imageSmoothingQuality = "high";
    context.drawImage(img, 0, 0, canvas.width, canvas.height);

    const best = await encode(canvas, "image/jpeg", 0.95);
    if (best.size <= maxBytes) {
      // already fits at high quality; if it's under the minimum we can't add detail, return as-is
      return { blob: best, width: canvas.width, height: canvas.height, quality: 0.95 };
    }
    let lo = 0.05;
    let hi = 0.95;
    let found: Blob | null = null;
    let foundQ = 0;
    for (let i = 0; i < 8; i += 1) {
      const q = (lo + hi) / 2;
      const blob = await encode(canvas, "image/jpeg", q);
      if (blob.size <= maxBytes) {
        found = blob;
        foundQ = q;
        lo = q;
      } else hi = q;
    }
    if (found && (found.size >= minBytes || foundQ > 0.4)) return { blob: found, width: canvas.width, height: canvas.height, quality: foundQ };
    if (width && height) {
      // fixed dimensions required: return the best we have
      if (found) return { blob: found, width: canvas.width, height: canvas.height, quality: foundQ };
    }
    w *= 0.85;
    h *= 0.85;
  }
  throw new Error("Could not reach the target size. Try a larger maximum.");
}

export default function ResizeImageToKB({ examMode = false }: { examMode?: boolean }) {
  const [file, setFile] = useState<File | null>(null);
  const [presetId, setPresetId] = useState(examMode ? EXAM_PRESETS[0].id : "custom");
  const [minKb, setMinKb] = useState("0");
  const [maxKb, setMaxKb] = useState("100");
  const [width, setWidth] = useState("");
  const [height, setHeight] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ file: File; width: number; height: number } | null>(null);
  const [error, setError] = useState("");

  const preset = EXAM_PRESETS.find((p) => p.id === presetId);
  useEffect(() => {
    if (!preset) return;
    setMinKb(String(preset.minKb));
    setMaxKb(String(preset.maxKb));
    setWidth(preset.width ? String(preset.width) : "");
    setHeight(preset.height ? String(preset.height) : "");
  }, [preset]);

  const previewUrl = useObjectUrl(result?.file);

  const run = async () => {
    if (!file) return;
    const max = Number(maxKb) * 1024;
    const min = Number(minKb || 0) * 1024;
    if (!(max > 0) || min > max) {
      setError("Enter a valid size range.");
      return;
    }
    setBusy(true);
    setError("");
    setResult(null);
    try {
      const img = await loadImageFile(file);
      const w = Number(width) || undefined;
      const h = Number(height) || undefined;
      const out = await compressToRange(img, max, min, w ?? (h ? (img.width * h) / img.height : undefined), h ?? (w ? (img.height * w) / img.width : undefined));
      setResult({ file: new File([out.blob], renameWithSuffix(file.name, `${Math.round(out.blob.size / 1024)}kb`, "jpg"), { type: "image/jpeg" }), width: out.width, height: out.height });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to resize.");
    } finally {
      setBusy(false);
    }
  };

  const size = result?.file.size ?? 0;
  const inRange = result ? size <= Number(maxKb) * 1024 && size >= Number(minKb || 0) * 1024 : false;

  return (
    <ToolFrame
      title={examMode ? "Exam Photo & Signature Resizer" : "Resize Image to KB"}
      description={
        examMode
          ? "Resize your photo, signature or thumb impression to the exact KB size and pixel dimensions required by SSC, IBPS, SBI, UPSC, NEET, JEE and other online application forms."
          : "Compress a photo to an exact file size such as 20 KB, 50 KB, 100 KB or 200 KB — ideal for government forms and job portals."
      }
    >
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Requirement">
          <select className="input" value={presetId} onChange={(e) => setPresetId(e.target.value)}>
            <option value="custom">Custom size</option>
            {EXAM_PRESETS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
          </select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Min KB"><input className="input" type="number" min={0} value={minKb} onChange={(e) => { setMinKb(e.target.value); setPresetId("custom"); }} /></Field>
          <Field label="Max KB"><input className="input" type="number" min={1} value={maxKb} onChange={(e) => { setMaxKb(e.target.value); setPresetId("custom"); }} /></Field>
        </div>
        <div className="grid grid-cols-2 gap-3 md:col-span-2">
          <Field label="Width px (optional)"><input className="input" type="number" value={width} onChange={(e) => { setWidth(e.target.value); setPresetId("custom"); }} /></Field>
          <Field label="Height px (optional)"><input className="input" type="number" value={height} onChange={(e) => { setHeight(e.target.value); setPresetId("custom"); }} /></Field>
        </div>
      </div>
      {!examMode ? (
        <div className="tm-chip-row">
          {[20, 50, 100, 200, 500].map((kb) => (
            <button key={kb} type="button" className="tm-chip" onClick={() => { setPresetId("custom"); setMinKb("0"); setMaxKb(String(kb)); }}>Under {kb} KB</button>
          ))}
        </div>
      ) : null}
      {file ? (
        <div className="tm-file-row text-sm">
          <span className="min-w-0 flex-1 truncate">{file.name} · {formatBytes(file.size)}</span>
          <button type="button" className="btn-ghost btn-sm" onClick={() => { setFile(null); setResult(null); }}>Change</button>
        </div>
      ) : (
        <FileDropZone accept="image/*" onFiles={([f]) => { setFile(f); setResult(null); }} hint="JPG, PNG or WebP" />
      )}
      <button type="button" className="btn" disabled={!file || busy} onClick={run}>
        {busy ? <span className="inline-flex items-center gap-2"><Loader2 size={16} className="animate-spin" /> Resizing…</span> : "Resize"}
      </button>
      {error ? <p className="tm-error">{error}</p> : null}
      {result ? (
        <div className="neu-card space-y-3 p-5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={previewUrl} alt="Resized preview" className="tm-preview-img" style={{ maxHeight: 240 }} />
          <p className={inRange ? "tm-success" : "tm-error"}>
            {formatBytes(size)} · {result.width}×{result.height}px · JPG
            {inRange ? " — within the required range" : size < Number(minKb) * 1024 ? " — below the minimum; use a larger or more detailed image" : ""}
          </p>
          <button type="button" className="btn" onClick={() => downloadFile(result.file)}>Download</button>
        </div>
      ) : null}
      {examMode ? <p className="text-xs text-slate-400">Requirements change between notifications — always check the official advertisement before uploading.</p> : null}
    </ToolFrame>
  );
}
