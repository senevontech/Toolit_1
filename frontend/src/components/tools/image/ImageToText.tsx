"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import CopyButton from "@/components/tools/common/CopyButton";
import FileDropZone from "@/components/tools/common/FileDropZone";
import ToolFrame, { Field } from "@/components/tools/common/ToolFrame";
import { downloadFile } from "@/lib/downloadUtils";

const LANGS: Array<[string, string]> = [
  ["eng", "English"],
  ["hin", "Hindi"],
  ["eng+hin", "English + Hindi"],
  ["ben", "Bengali"],
  ["tam", "Tamil"],
  ["tel", "Telugu"],
  ["mar", "Marathi"],
  ["guj", "Gujarati"],
  ["kan", "Kannada"],
  ["mal", "Malayalam"],
  ["pan", "Punjabi"],
  ["urd", "Urdu"],
  ["fra", "French"],
  ["deu", "German"],
  ["spa", "Spanish"],
];

/** Renders each PDF page to a canvas so it can be OCR'd. */
async function pdfToCanvases(file: File, onPage: (n: number, total: number) => void) {
  const pdfjs = (await import("pdfjs-dist/legacy/build/pdf.mjs")) as unknown as {
    GlobalWorkerOptions: { workerSrc: string };
    version: string;
    getDocument: (src: { data: ArrayBuffer }) => { promise: Promise<{ numPages: number; getPage: (n: number) => Promise<{ getViewport: (o: { scale: number }) => { width: number; height: number }; render: (o: unknown) => { promise: Promise<void> } }> }> };
  };
  pdfjs.GlobalWorkerOptions.workerSrc = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${pdfjs.version}/legacy/build/pdf.worker.min.mjs`;
  const doc = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
  const canvases: HTMLCanvasElement[] = [];
  const total = Math.min(doc.numPages, 30);
  for (let i = 1; i <= total; i += 1) {
    onPage(i, total);
    const page = await doc.getPage(i);
    const viewport = page.getViewport({ scale: 2 });
    const canvas = document.createElement("canvas");
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    await page.render({ canvasContext: canvas.getContext("2d"), viewport }).promise;
    canvases.push(canvas);
  }
  return canvases;
}

export default function ImageToText() {
  const [lang, setLang] = useState("eng");
  const [status, setStatus] = useState("");
  const [progress, setProgress] = useState(0);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const run = async ([file]: File[]) => {
    setBusy(true);
    setError("");
    setText("");
    setProgress(0);
    try {
      const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
      const sources: Array<File | HTMLCanvasElement> = isPdf
        ? await pdfToCanvases(file, (n, total) => setStatus(`Rendering page ${n} of ${total}…`))
        : [file];
      setStatus("Loading OCR engine and language data (first time only)…");
      const { createWorker } = await import("tesseract.js");
      let page = 0;
      const worker = await createWorker(lang.split("+"), 1, {
        logger: (m: { status: string; progress: number }) => {
          if (m.status === "recognizing text") {
            setStatus(sources.length > 1 ? `Reading page ${page + 1} of ${sources.length}…` : "Reading text…");
            setProgress(Math.round(((page + m.progress) / sources.length) * 100));
          }
        },
      });
      const parts: string[] = [];
      for (page = 0; page < sources.length; page += 1) {
        const { data } = await worker.recognize(sources[page]);
        parts.push(sources.length > 1 ? `--- Page ${page + 1} ---\n${data.text.trim()}` : data.text.trim());
      }
      await worker.terminate();
      const result = parts.join("\n\n");
      setText(result || "");
      if (!result.trim()) setError("No text was found. Try a sharper image or a different language.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "OCR failed.");
    } finally {
      setBusy(false);
      setStatus("");
    }
  };

  return (
    <ToolFrame title="Image to Text (OCR)" description="Extract text from photos, screenshots, scanned documents and PDFs. Supports English, Hindi and other Indian languages — runs entirely in your browser.">
      <Field label="Text language">
        <select className="input" value={lang} onChange={(e) => setLang(e.target.value)} disabled={busy}>
          {LANGS.map(([code, name]) => <option key={code} value={code}>{name}</option>)}
        </select>
      </Field>
      {busy ? (
        <div className="space-y-2">
          <p className="inline-flex items-center gap-2 text-sm"><Loader2 size={16} className="animate-spin" /> {status}</p>
          <div className="tm-progress"><div className="tm-progress__bar" style={{ width: `${progress}%` }} /></div>
        </div>
      ) : (
        <FileDropZone accept="image/*,.pdf,application/pdf" onFiles={run} hint="JPG, PNG, WebP, BMP or PDF (first 30 pages)" />
      )}
      {error ? <p className="tm-error">{error}</p> : null}
      {text ? (
        <>
          <textarea className="input" rows={14} value={text} onChange={(e) => setText(e.target.value)} />
          <div className="flex gap-3">
            <CopyButton value={text} />
            <button type="button" className="btn-ghost btn-sm" onClick={() => downloadFile(new Blob([text], { type: "text/plain;charset=utf-8" }), "extracted-text.txt")}>Download .txt</button>
          </div>
        </>
      ) : null}
    </ToolFrame>
  );
}
