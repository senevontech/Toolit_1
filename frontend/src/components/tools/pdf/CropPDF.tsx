"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { PDFDocument } from "pdf-lib";
import FileDropZone from "@/components/tools/common/FileDropZone";
import ToolFrame, { Field } from "@/components/tools/common/ToolFrame";
import { downloadFile } from "@/lib/downloadUtils";
import { openPdf, renderPage } from "@/lib/pdfRender";

type Margins = { top: number; right: number; bottom: number; left: number };

export default function CropPDF() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<{ url: string; ratio: number } | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [m, setM] = useState<Margins>({ top: 5, right: 5, bottom: 5, left: 5 });
  const [scope, setScope] = useState<"all" | "first" | "custom">("all");
  const [range, setRange] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!file) return;
    let cancelled = false;
    (async () => {
      try {
        const doc = await openPdf(await file.arrayBuffer());
        const { canvas, width, height } = await renderPage(doc, 1, 600);
        if (!cancelled) {
          setPageCount(doc.numPages);
          setPreview({ url: canvas.toDataURL("image/jpeg", 0.85), ratio: height / width });
        }
      } catch {
        if (!cancelled) setError("Could not open this PDF.");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [file]);

  const pagesToCrop = (): number[] => {
    if (scope === "all") return Array.from({ length: pageCount }, (_, i) => i);
    if (scope === "first") return [0];
    const set = new Set<number>();
    for (const part of range.split(",")) {
      const [a, b] = part.trim().split("-").map(Number);
      if (!a) continue;
      for (let p = a; p <= (b || a); p += 1) if (p >= 1 && p <= pageCount) set.add(p - 1);
    }
    return [...set];
  };

  const crop = async () => {
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      const pdf = await PDFDocument.load(await file.arrayBuffer());
      const pages = pdf.getPages();
      for (const i of pagesToCrop()) {
        const page = pages[i];
        const { x, y, width, height } = page.getMediaBox();
        const left = (m.left / 100) * width;
        const right = (m.right / 100) * width;
        const top = (m.top / 100) * height;
        const bottom = (m.bottom / 100) * height;
        page.setCropBox(x + left, y + bottom, width - left - right, height - top - bottom);
      }
      const bytes = await pdf.save();
      downloadFile(new File([bytes as BlobPart], file.name.replace(/\.pdf$/i, "") + "-cropped.pdf", { type: "application/pdf" }));
    } catch {
      setError("Could not crop this PDF. If it is password-protected, unlock it first.");
    } finally {
      setBusy(false);
    }
  };

  const slider = (key: keyof Margins, label: string) => (
    <Field key={key} label={`${label}: ${m[key]}%`}>
      <input type="range" min={0} max={45} value={m[key]} onChange={(e) => setM((p) => ({ ...p, [key]: Number(e.target.value) }))} className="w-full" />
    </Field>
  );

  return (
    <ToolFrame title="Crop PDF" description="Trim white margins or cut PDF pages down to the area you need. Apply to all pages or a page range.">
      {!file ? (
        <FileDropZone accept=".pdf,application/pdf" onFiles={([f]) => setFile(f)} hint="Select a PDF" />
      ) : (
        <div className="grid gap-6 md:grid-cols-[1fr_300px]">
          <div className="relative mx-auto w-full max-w-md overflow-hidden rounded bg-white shadow" style={{ aspectRatio: preview ? `1 / ${preview.ratio}` : "1 / 1.414" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {preview ? <img src={preview.url} alt="First page" className="h-full w-full" /> : <Loader2 className="absolute left-1/2 top-1/2 animate-spin" />}
            <div
              className="pointer-events-none absolute"
              style={{ top: `${m.top}%`, right: `${m.right}%`, bottom: `${m.bottom}%`, left: `${m.left}%`, border: "2px solid #f97316", boxShadow: "0 0 0 9999px rgba(0,0,0,0.45)" }}
            />
          </div>
          <div className="space-y-4">
            {slider("top", "Top")}
            {slider("bottom", "Bottom")}
            {slider("left", "Left")}
            {slider("right", "Right")}
            <Field label="Apply to">
              <select className="input" value={scope} onChange={(e) => setScope(e.target.value as typeof scope)}>
                <option value="all">All {pageCount} pages</option>
                <option value="first">First page only</option>
                <option value="custom">Specific pages</option>
              </select>
            </Field>
            {scope === "custom" ? <input className="input" value={range} onChange={(e) => setRange(e.target.value)} placeholder="e.g. 1-3, 5, 8" /> : null}
            <button type="button" className="btn w-full" disabled={busy || !preview} onClick={crop}>{busy ? "Cropping…" : "Crop PDF"}</button>
            <button type="button" className="btn-ghost btn-sm" onClick={() => { setFile(null); setPreview(null); }}>Choose another PDF</button>
            {error ? <p className="tm-error">{error}</p> : null}
          </div>
        </div>
      )}
    </ToolFrame>
  );
}
