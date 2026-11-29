"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { ChevronLeft, ChevronRight, Loader2, Trash2 } from "lucide-react";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import FileDropZone from "@/components/tools/common/FileDropZone";
import ToolFrame, { Field } from "@/components/tools/common/ToolFrame";
import { downloadFile } from "@/lib/downloadUtils";
import { loadImageFile } from "@/lib/imageProcessing";
import { openPdf, renderPage, type PdfDoc } from "@/lib/pdfRender";

/** Positions are fractions of the page (0–1) measured from the top-left, so they survive any preview size. */
type Item =
  | { id: number; page: number; kind: "image"; dataUrl: string; x: number; y: number; w: number; aspect: number }
  | { id: number; page: number; kind: "text"; text: string; x: number; y: number; size: number; color: string };

/** Omit that distributes over the union (plain Omit would collapse it). */
type NewItem = Item extends infer T ? (T extends Item ? Omit<T, "id" | "page"> : never) : never;

const PREVIEW_WIDTH = 720;
const SCRIPT_FONTS = ["'Brush Script MT', cursive", "'Segoe Script', cursive", "'Lucida Handwriting', cursive", "cursive"];

function SignaturePad({ onDone }: { onDone: (dataUrl: string) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const [color, setColor] = useState("#1e3a8a");
  const [empty, setEmpty] = useState(true);

  const pos = (e: ReactPointerEvent) => {
    const r = ref.current!.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * ref.current!.width, ((e.clientY - r.top) / r.height) * ref.current!.height];
  };

  return (
    <div className="space-y-2">
      <canvas
        ref={ref}
        width={600}
        height={200}
        className="w-full touch-none rounded-xl bg-white"
        style={{ cursor: "crosshair", aspectRatio: "3 / 1" }}
        onPointerDown={(e) => {
          drawing.current = true;
          const ctx = ref.current!.getContext("2d")!;
          ctx.strokeStyle = color;
          ctx.lineWidth = 3.2;
          ctx.lineCap = "round";
          ctx.lineJoin = "round";
          ctx.beginPath();
          ctx.moveTo(...(pos(e) as [number, number]));
          (e.target as Element).setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!drawing.current) return;
          const ctx = ref.current!.getContext("2d")!;
          ctx.lineTo(...(pos(e) as [number, number]));
          ctx.stroke();
          setEmpty(false);
        }}
        onPointerUp={() => (drawing.current = false)}
      />
      <div className="flex flex-wrap items-center gap-3">
        <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="h-9 w-12 cursor-pointer rounded" aria-label="Ink colour" />
        <button type="button" className="btn-ghost btn-sm" onClick={() => { ref.current!.getContext("2d")!.clearRect(0, 0, 600, 200); setEmpty(true); }}>Clear</button>
        <button type="button" className="btn btn-sm" disabled={empty} onClick={() => onDone(trimCanvas(ref.current!))}>Use this signature</button>
      </div>
    </div>
  );
}

/** Crops transparent margins so the signature box hugs the ink. */
function trimCanvas(source: HTMLCanvasElement) {
  const ctx = source.getContext("2d")!;
  const { data, width, height } = ctx.getImageData(0, 0, source.width, source.height);
  let minX = width, minY = height, maxX = 0, maxY = 0;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (data[(y * width + x) * 4 + 3] > 10) {
        minX = Math.min(minX, x); maxX = Math.max(maxX, x);
        minY = Math.min(minY, y); maxY = Math.max(maxY, y);
      }
    }
  }
  if (maxX <= minX || maxY <= minY) return source.toDataURL("image/png");
  const pad = 6;
  const out = document.createElement("canvas");
  out.width = maxX - minX + pad * 2;
  out.height = maxY - minY + pad * 2;
  out.getContext("2d")!.drawImage(source, minX - pad, minY - pad, out.width, out.height, 0, 0, out.width, out.height);
  return out.toDataURL("image/png");
}

function typedSignature(text: string, font: string, color: string) {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d")!;
  ctx.font = `64px ${font}`;
  const w = Math.ceil(ctx.measureText(text).width) + 24;
  canvas.width = w;
  canvas.height = 100;
  ctx.font = `64px ${font}`;
  ctx.fillStyle = color;
  ctx.textBaseline = "middle";
  ctx.fillText(text, 12, 54);
  return canvas.toDataURL("image/png");
}

export default function SignPDF() {
  const [file, setFile] = useState<File | null>(null);
  const [doc, setDoc] = useState<PdfDoc | null>(null);
  const [pageNum, setPageNum] = useState(1);
  const [preview, setPreview] = useState<{ url: string; ratio: number } | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [tab, setTab] = useState<"draw" | "type" | "upload">("draw");
  const [typed, setTyped] = useState("");
  const [font, setFont] = useState(SCRIPT_FONTS[0]);
  const [typedColor, setTypedColor] = useState("#1e3a8a");
  const [signature, setSignature] = useState<{ dataUrl: string; aspect: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const pageRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; dx: number; dy: number } | null>(null);
  const nextId = useRef(1);
  const [pageWidthPx, setPageWidthPx] = useState(PREVIEW_WIDTH);

  // text sizes are relative to page width, so track the rendered width of the preview
  useEffect(() => {
    const el = pageRef.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setPageWidthPx(entry.contentRect.width));
    observer.observe(el);
    return () => observer.disconnect();
  }, [doc]);

  useEffect(() => {
    if (!file) return;
    let cancelled = false;
    void file.arrayBuffer().then(openPdf).then((d) => !cancelled && setDoc(d)).catch(() => setError("Could not open this PDF. If it is password-protected, unlock it first."));
    return () => { cancelled = true; };
  }, [file]);

  useEffect(() => {
    if (!doc) return;
    let cancelled = false;
    void renderPage(doc, pageNum, PREVIEW_WIDTH).then(({ canvas, width, height }) => {
      if (!cancelled) setPreview({ url: canvas.toDataURL("image/jpeg", 0.85), ratio: height / width });
    });
    return () => { cancelled = true; };
  }, [doc, pageNum]);

  const applySignature = useCallback((dataUrl: string) => {
    const img = new Image();
    img.onload = () => setSignature({ dataUrl, aspect: img.height / img.width });
    img.src = dataUrl;
  }, []);

  const place = (item: NewItem) => {
    const id = nextId.current++;
    setItems((list) => [...list, { ...item, id, page: pageNum } as Item]);
    setSelected(id);
  };

  const onPointerMove = (e: ReactPointerEvent) => {
    if (!drag.current || !pageRef.current) return;
    const r = pageRef.current.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - drag.current.dx;
    const y = (e.clientY - r.top) / r.height - drag.current.dy;
    const id = drag.current.id;
    setItems((list) => list.map((it) => (it.id === id ? { ...it, x: Math.min(0.98, Math.max(0, x)), y: Math.min(0.98, Math.max(0, y)) } : it)));
  };

  const save = async () => {
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      const pdf = await PDFDocument.load(await file.arrayBuffer());
      const helvetica = await pdf.embedFont(StandardFonts.Helvetica);
      const pages = pdf.getPages();
      for (const it of items) {
        const page = pages[it.page - 1];
        const { width: W, height: H } = page.getSize();
        if (it.kind === "image") {
          const png = await pdf.embedPng(it.dataUrl);
          const w = it.w * W;
          const h = w * it.aspect; // aspect = image height / width
          page.drawImage(png, { x: it.x * W, y: H - it.y * H - h, width: w, height: h });
        } else {
          const size = it.size * (W / PREVIEW_WIDTH);
          const hexColor = it.color.replace("#", "");
          page.drawText(it.text, {
            x: it.x * W,
            y: H - it.y * H - size * 0.85,
            size,
            font: helvetica,
            color: rgb(parseInt(hexColor.slice(0, 2), 16) / 255, parseInt(hexColor.slice(2, 4), 16) / 255, parseInt(hexColor.slice(4, 6), 16) / 255),
          });
        }
      }
      const bytes = await pdf.save();
      downloadFile(new File([bytes as BlobPart], file.name.replace(/\.pdf$/i, "") + "-signed.pdf", { type: "application/pdf" }));
    } catch (err) {
      setError(err instanceof Error && /encrypt/i.test(err.message) ? "This PDF is encrypted. Unlock it first, then sign." : "Could not save the signed PDF.");
    } finally {
      setBusy(false);
    }
  };

  if (!file || !doc) {
    return (
      <ToolFrame title="Sign PDF" description="Sign PDFs online: draw, type or upload your signature, place it anywhere, and add names or dates. Your document never leaves your device.">
        <FileDropZone accept=".pdf,application/pdf" onFiles={([f]) => { setFile(f); setItems([]); setPageNum(1); }} hint="Select the PDF you want to sign" />
        {error ? <p className="tm-error">{error}</p> : null}
      </ToolFrame>
    );
  }

  const pageItems = items.filter((it) => it.page === pageNum);
  const sel = items.find((it) => it.id === selected);

  return (
    <ToolFrame title="Sign PDF" description="Click “Place” to add your signature or text to the current page, then drag it into position.">
      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <div className="space-y-3">
          <div className="flex items-center justify-center gap-3 text-sm">
            <button type="button" className="btn-ghost btn-sm" disabled={pageNum <= 1} onClick={() => setPageNum((p) => p - 1)} aria-label="Previous page"><ChevronLeft size={16} /></button>
            Page {pageNum} of {doc.numPages}
            <button type="button" className="btn-ghost btn-sm" disabled={pageNum >= doc.numPages} onClick={() => setPageNum((p) => p + 1)} aria-label="Next page"><ChevronRight size={16} /></button>
          </div>
          <div
            ref={pageRef}
            className="relative mx-auto touch-none select-none overflow-hidden rounded bg-white shadow-lg"
            style={{ width: "100%", maxWidth: PREVIEW_WIDTH, aspectRatio: preview ? `1 / ${preview.ratio}` : "1 / 1.414" }}
            onPointerMove={onPointerMove}
            onPointerUp={() => (drag.current = null)}
            onPointerDown={() => setSelected(null)}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {preview ? <img src={preview.url} alt={`Page ${pageNum}`} className="h-full w-full" draggable={false} /> : <Loader2 className="absolute left-1/2 top-1/2 animate-spin" />}
            {pageItems.map((it) => (
              <div
                key={it.id}
                className="absolute"
                style={{
                  left: `${it.x * 100}%`,
                  top: `${it.y * 100}%`,
                  width: it.kind === "image" ? `${it.w * 100}%` : undefined,
                  outline: it.id === selected ? "2px dashed #f97316" : "1px dashed rgba(249,115,22,0.35)",
                  cursor: "move",
                  whiteSpace: "nowrap",
                  fontFamily: "Helvetica, Arial, sans-serif",
                  fontSize: it.kind === "text" ? (it.size * pageWidthPx) / PREVIEW_WIDTH : undefined,
                  lineHeight: 1,
                  color: it.kind === "text" ? it.color : undefined,
                }}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  const r = pageRef.current!.getBoundingClientRect();
                  drag.current = { id: it.id, dx: (e.clientX - r.left) / r.width - it.x, dy: (e.clientY - r.top) / r.height - it.y };
                  setSelected(it.id);
                  (e.currentTarget as Element).setPointerCapture(e.pointerId);
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {it.kind === "image" ? <img src={it.dataUrl} alt="Signature" className="w-full" draggable={false} /> : it.text}
              </div>
            ))}
          </div>
        </div>

        <aside className="space-y-5">
          <section className="neu-card space-y-3 p-4">
            <p className="font-bold">Your signature</p>
            <div className="tm-segmented" role="group">
              {(["draw", "type", "upload"] as const).map((t) => (
                <button key={t} type="button" aria-pressed={tab === t} onClick={() => setTab(t)}>{t[0].toUpperCase() + t.slice(1)}</button>
              ))}
            </div>
            {tab === "draw" ? <SignaturePad onDone={applySignature} /> : null}
            {tab === "type" ? (
              <div className="space-y-2">
                <input className="input" value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="Type your name" />
                <div className="grid gap-2">
                  {SCRIPT_FONTS.map((f) => (
                    <button key={f} type="button" onClick={() => setFont(f)} className="rounded-lg bg-white px-3 py-2 text-left text-2xl text-slate-900" style={{ fontFamily: f, outline: font === f ? "2px solid #f97316" : "none" }}>{typed || "Your Name"}</button>
                  ))}
                </div>
                <div className="flex items-center gap-3">
                  <input type="color" value={typedColor} onChange={(e) => setTypedColor(e.target.value)} className="h-9 w-12 cursor-pointer rounded" aria-label="Ink colour" />
                  <button type="button" className="btn btn-sm" disabled={!typed.trim()} onClick={() => applySignature(typedSignature(typed.trim(), font, typedColor))}>Use this signature</button>
                </div>
              </div>
            ) : null}
            {tab === "upload" ? (
              <FileDropZone accept="image/png,image/jpeg,image/webp" onFiles={async ([f]) => {
                const img = await loadImageFile(f);
                const c = document.createElement("canvas");
                c.width = img.width; c.height = img.height;
                c.getContext("2d")!.drawImage(img, 0, 0);
                applySignature(c.toDataURL("image/png"));
              }} hint="Transparent PNG works best" />
            ) : null}
            {signature ? (
              <div className="flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={signature.dataUrl} alt="Signature" className="h-12 rounded bg-white p-1" />
                <button type="button" className="btn btn-sm" onClick={() => place({ kind: "image", dataUrl: signature.dataUrl, aspect: signature.aspect, x: 0.55, y: 0.8, w: 0.28 })}>Place on page {pageNum}</button>
              </div>
            ) : null}
          </section>

          <section className="neu-card space-y-2 p-4">
            <p className="font-bold">Add text</p>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn-outline btn-sm" onClick={() => place({ kind: "text", text: "Your name", x: 0.1, y: 0.8, size: 16, color: "#000000" })}>Text</button>
              <button type="button" className="btn-outline btn-sm" onClick={() => place({ kind: "text", text: new Date().toLocaleDateString("en-IN"), x: 0.1, y: 0.85, size: 14, color: "#000000" })}>Today&apos;s date</button>
              <button type="button" className="btn-outline btn-sm" onClick={() => place({ kind: "text", text: "✓", x: 0.1, y: 0.5, size: 20, color: "#000000" })}>Tick ✓</button>
            </div>
          </section>

          {sel ? (
            <section className="neu-card space-y-3 p-4">
              <p className="font-bold">Selected item</p>
              {sel.kind === "text" ? (
                <>
                  <input className="input" value={sel.text} onChange={(e) => setItems((l) => l.map((it) => (it.id === sel.id && it.kind === "text" ? { ...it, text: e.target.value } : it)))} />
                  <Field label={`Size: ${sel.size}`}><input type="range" min={8} max={48} value={sel.size} onChange={(e) => setItems((l) => l.map((it) => (it.id === sel.id && it.kind === "text" ? { ...it, size: Number(e.target.value) } : it)))} className="w-full" /></Field>
                  <input type="color" value={sel.color} onChange={(e) => setItems((l) => l.map((it) => (it.id === sel.id && it.kind === "text" ? { ...it, color: e.target.value } : it)))} className="h-9 w-12 cursor-pointer rounded" aria-label="Text colour" />
                </>
              ) : (
                <Field label="Size"><input type="range" min={0.08} max={0.7} step={0.01} value={sel.w} onChange={(e) => setItems((l) => l.map((it) => (it.id === sel.id && it.kind === "image" ? { ...it, w: Number(e.target.value) } : it)))} className="w-full" /></Field>
              )}
              <button type="button" className="btn-ghost btn-sm inline-flex items-center gap-1" onClick={() => { setItems((l) => l.filter((it) => it.id !== sel.id)); setSelected(null); }}><Trash2 size={14} /> Remove</button>
            </section>
          ) : null}

          <button type="button" className="btn w-full" disabled={!items.length || busy} onClick={save}>
            {busy ? "Saving…" : `Download signed PDF (${items.length} item${items.length === 1 ? "" : "s"})`}
          </button>
          <button type="button" className="btn-ghost btn-sm" onClick={() => { setFile(null); setDoc(null); setPreview(null); setItems([]); }}>Use a different PDF</button>
          {error ? <p className="tm-error">{error}</p> : null}
          <p className="text-xs text-slate-400">This adds a visual signature. It is not a certificate-based digital signature (DSC).</p>
        </aside>
      </div>
    </ToolFrame>
  );
}
