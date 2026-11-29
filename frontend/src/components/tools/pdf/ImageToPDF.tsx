"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, Loader2, X } from "lucide-react";
import { PDFDocument } from "pdf-lib";
import FileDropZone, { formatBytes } from "@/components/tools/common/FileDropZone";
import ToolFrame, { Field } from "@/components/tools/common/ToolFrame";
import { downloadFile } from "@/lib/downloadUtils";
import { createCanvas, loadImageFile } from "@/lib/imageProcessing";

// PDF points (1/72 inch)
const PAGE_SIZES: Record<string, [number, number] | null> = {
  fit: null,
  a4: [595.28, 841.89],
  letter: [612, 792],
  legal: [612, 1008],
};

/** pdf-lib embeds only JPG/PNG — re-encode anything else (WebP, GIF, BMP, HEIC-decoded) to JPG. */
async function toEmbeddable(file: File): Promise<{ bytes: ArrayBuffer; kind: "jpg" | "png" }> {
  if (file.type === "image/jpeg") return { bytes: await file.arrayBuffer(), kind: "jpg" };
  if (file.type === "image/png") return { bytes: await file.arrayBuffer(), kind: "png" };
  const img = await loadImageFile(file);
  const { canvas, context } = createCanvas(img.width, img.height);
  context.fillStyle = "#fff";
  context.fillRect(0, 0, img.width, img.height);
  context.drawImage(img, 0, 0);
  const blob = await new Promise<Blob>((resolve) => canvas.toBlob((b) => resolve(b!), "image/jpeg", 0.92));
  return { bytes: await blob.arrayBuffer(), kind: "jpg" };
}

export default function ImageToPDF() {
  const [files, setFiles] = useState<File[]>([]);
  const [pageSize, setPageSize] = useState("a4");
  const [orientation, setOrientation] = useState<"auto" | "portrait" | "landscape">("auto");
  const [margin, setMargin] = useState(20);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const move = (i: number, d: number) =>
    setFiles((prev) => {
      const next = [...prev];
      const t = i + d;
      if (t < 0 || t >= next.length) return prev;
      [next[i], next[t]] = [next[t], next[i]];
      return next;
    });

  const build = async () => {
    setBusy(true);
    setError("");
    try {
      const pdf = await PDFDocument.create();
      for (const file of files) {
        const { bytes, kind } = await toEmbeddable(file);
        const image = kind === "jpg" ? await pdf.embedJpg(bytes) : await pdf.embedPng(bytes);
        const size = PAGE_SIZES[pageSize];
        if (!size) {
          const page = pdf.addPage([image.width + margin * 2, image.height + margin * 2]);
          page.drawImage(image, { x: margin, y: margin, width: image.width, height: image.height });
          continue;
        }
        const landscape = orientation === "landscape" || (orientation === "auto" && image.width > image.height);
        const [pw, ph] = landscape ? [size[1], size[0]] : size;
        const page = pdf.addPage([pw, ph]);
        const scale = Math.min((pw - margin * 2) / image.width, (ph - margin * 2) / image.height, 1.5);
        const w = image.width * scale;
        const h = image.height * scale;
        page.drawImage(image, { x: (pw - w) / 2, y: (ph - h) / 2, width: w, height: h });
      }
      const bytes = await pdf.save();
      downloadFile(new File([bytes as BlobPart], files.length === 1 ? files[0].name.replace(/\.[^.]+$/, ".pdf") : "images.pdf", { type: "application/pdf" }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create the PDF.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <ToolFrame title="JPG to PDF" description="Convert JPG, PNG, WebP and other images into a single PDF. Reorder pages, pick A4 or Letter size and set margins.">
      <FileDropZone accept="image/*" multiple onFiles={(f) => setFiles((prev) => [...prev, ...f.filter((x) => x.type.startsWith("image/"))])} hint="Add as many images as you like — each becomes one page" />
      {files.length ? (
        <ul className="space-y-2">
          {files.map((f, i) => (
            <li key={`${f.name}-${i}`} className="tm-file-row text-sm">
              <span className="w-6 text-center opacity-60">{i + 1}</span>
              <span className="min-w-0 flex-1 truncate">{f.name} · {formatBytes(f.size)}</span>
              <button type="button" className="btn-ghost btn-sm" onClick={() => move(i, -1)} aria-label="Move up"><ArrowUp size={14} /></button>
              <button type="button" className="btn-ghost btn-sm" onClick={() => move(i, 1)} aria-label="Move down"><ArrowDown size={14} /></button>
              <button type="button" className="btn-ghost btn-sm" onClick={() => setFiles((p) => p.filter((_, j) => j !== i))} aria-label="Remove"><X size={14} /></button>
            </li>
          ))}
        </ul>
      ) : null}
      <div className="grid gap-4 md:grid-cols-3">
        <Field label="Page size">
          <select className="input" value={pageSize} onChange={(e) => setPageSize(e.target.value)}>
            <option value="a4">A4</option>
            <option value="letter">US Letter</option>
            <option value="legal">Legal</option>
            <option value="fit">Same as image</option>
          </select>
        </Field>
        <Field label="Orientation">
          <select className="input" value={orientation} onChange={(e) => setOrientation(e.target.value as typeof orientation)} disabled={pageSize === "fit"}>
            <option value="auto">Auto (match image)</option>
            <option value="portrait">Portrait</option>
            <option value="landscape">Landscape</option>
          </select>
        </Field>
        <Field label="Margin">
          <select className="input" value={margin} onChange={(e) => setMargin(Number(e.target.value))}>
            <option value={0}>None</option>
            <option value={20}>Small</option>
            <option value={50}>Large</option>
          </select>
        </Field>
      </div>
      <button type="button" className="btn" disabled={!files.length || busy} onClick={build}>
        {busy ? <span className="inline-flex items-center gap-2"><Loader2 size={16} className="animate-spin" /> Creating PDF…</span> : `Convert ${files.length || ""} image${files.length === 1 ? "" : "s"} to PDF`}
      </button>
      {error ? <p className="tm-error">{error}</p> : null}
    </ToolFrame>
  );
}
