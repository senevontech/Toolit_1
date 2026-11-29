"use client";

import { useEffect, useState } from "react";
import CopyButton from "@/components/tools/common/CopyButton";
import FileDropZone from "@/components/tools/common/FileDropZone";
import ToolFrame, { Field } from "@/components/tools/common/ToolFrame";
import { downloadAsZip } from "@/lib/downloadUtils";
import { createCanvas, loadImageFile } from "@/lib/imageProcessing";

const SIZES = [
  { size: 16, name: "favicon-16x16.png" },
  { size: 32, name: "favicon-32x32.png" },
  { size: 48, name: "favicon-48x48.png" },
  { size: 180, name: "apple-touch-icon.png" },
  { size: 192, name: "android-chrome-192x192.png" },
  { size: 512, name: "android-chrome-512x512.png" },
];

async function toPng(source: CanvasImageSource, size: number, padding: number, background: string, rounded: boolean) {
  const { canvas, context } = createCanvas(size, size);
  if (background !== "transparent") {
    context.fillStyle = background;
    if (rounded) {
      context.beginPath();
      context.roundRect(0, 0, size, size, size * 0.2);
      context.fill();
    } else context.fillRect(0, 0, size, size);
  }
  const pad = (padding / 100) * size;
  context.imageSmoothingQuality = "high";
  const w = (source as HTMLImageElement).width || size;
  const h = (source as HTMLImageElement).height || size;
  const scale = Math.min((size - 2 * pad) / w, (size - 2 * pad) / h);
  context.drawImage(source, (size - w * scale) / 2, (size - h * scale) / 2, w * scale, h * scale);
  return new Promise<Blob>((resolve) => canvas.toBlob((b) => resolve(b!), "image/png"));
}

/** Builds a .ico containing PNG-encoded 16/32/48 images (supported by all modern browsers). */
async function buildIco(pngs: Blob[], sizes: number[]) {
  const buffers = await Promise.all(pngs.map((b) => b.arrayBuffer()));
  const headerSize = 6 + 16 * buffers.length;
  const total = headerSize + buffers.reduce((n, b) => n + b.byteLength, 0);
  const out = new DataView(new ArrayBuffer(total));
  out.setUint16(0, 0, true);
  out.setUint16(2, 1, true);
  out.setUint16(4, buffers.length, true);
  let offset = headerSize;
  buffers.forEach((buf, i) => {
    const e = 6 + i * 16;
    out.setUint8(e, sizes[i] >= 256 ? 0 : sizes[i]);
    out.setUint8(e + 1, sizes[i] >= 256 ? 0 : sizes[i]);
    out.setUint16(e + 4, 1, true);
    out.setUint16(e + 6, 32, true);
    out.setUint32(e + 8, buf.byteLength, true);
    out.setUint32(e + 12, offset, true);
    new Uint8Array(out.buffer, offset, buf.byteLength).set(new Uint8Array(buf));
    offset += buf.byteLength;
  });
  return new Blob([out.buffer], { type: "image/x-icon" });
}

const HTML = `<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">
<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">`;

export default function FaviconGenerator() {
  const [mode, setMode] = useState<"image" | "text">("text");
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [text, setText] = useState("T");
  const [textColor, setTextColor] = useState("#ffffff");
  const [background, setBackground] = useState("#f97316");
  const [rounded, setRounded] = useState(true);
  const [padding, setPadding] = useState(10);
  const [preview, setPreview] = useState("");

  const source = async (): Promise<CanvasImageSource | null> => {
    if (mode === "image") return image;
    const { canvas, context } = createCanvas(512, 512);
    context.fillStyle = textColor;
    context.textAlign = "center";
    context.textBaseline = "middle";
    const chars = [...text].slice(0, 3).join("");
    context.font = `bold ${chars.length > 1 ? 300 / chars.length + 120 : 400}px system-ui, sans-serif`;
    context.fillText(chars, 256, 280);
    return canvas;
  };

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const src = await source();
      if (!src) return setPreview("");
      const blob = await toPng(src, 192, mode === "text" ? 0 : padding, background, rounded);
      if (!cancelled) setPreview((old) => { if (old) URL.revokeObjectURL(old); return URL.createObjectURL(blob); });
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, image, text, textColor, background, rounded, padding]);

  const generate = async () => {
    const src = await source();
    if (!src) return;
    const pad = mode === "text" ? 0 : padding;
    const pngs = await Promise.all(SIZES.map((s) => toPng(src, s.size, pad, background, rounded)));
    const ico = await buildIco(pngs.slice(0, 3), [16, 32, 48]);
    const manifest = JSON.stringify(
      { name: "", short_name: "", icons: [{ src: "/android-chrome-192x192.png", sizes: "192x192", type: "image/png" }, { src: "/android-chrome-512x512.png", sizes: "512x512", type: "image/png" }], theme_color: background === "transparent" ? "#ffffff" : background, background_color: "#ffffff", display: "standalone" },
      null,
      2
    );
    await downloadAsZip(
      [
        new File([ico], "favicon.ico"),
        ...pngs.map((b, i) => new File([b], SIZES[i].name)),
        new File([manifest], "site.webmanifest"),
        new File([HTML], "README-html-snippet.txt"),
      ],
      "favicon-package.zip"
    );
  };

  return (
    <ToolFrame title="Favicon Generator" description="Create a complete favicon package — favicon.ico, Apple touch icon, Android icons and web manifest — from an image or a letter.">
      <div className="tm-segmented" role="group">
        <button type="button" aria-pressed={mode === "text"} onClick={() => setMode("text")}>From text / emoji</button>
        <button type="button" aria-pressed={mode === "image"} onClick={() => setMode("image")}>From image</button>
      </div>
      <div className="grid gap-6 md:grid-cols-[1fr_auto]">
        <div className="space-y-4">
          {mode === "text" ? (
            <div className="grid grid-cols-2 gap-3">
              <Field label="Text (1–3 characters)"><input className="input" value={text} maxLength={6} onChange={(e) => setText(e.target.value)} /></Field>
              <Field label="Text colour"><input type="color" value={textColor} onChange={(e) => setTextColor(e.target.value)} className="h-11 w-full cursor-pointer rounded" /></Field>
            </div>
          ) : (
            <>
              <FileDropZone accept="image/*" onFiles={async ([f]) => setImage(await loadImageFile(f))} hint="Square PNG or SVG works best (512×512 or larger)" />
              <Field label={`Padding: ${padding}%`}><input type="range" min={0} max={30} value={padding} onChange={(e) => setPadding(Number(e.target.value))} className="w-full" /></Field>
            </>
          )}
          <div className="grid grid-cols-2 gap-3">
            <Field label="Background">
              <div className="flex items-center gap-2">
                <input type="color" value={background === "transparent" ? "#ffffff" : background} onChange={(e) => setBackground(e.target.value)} className="h-11 w-16 cursor-pointer rounded" />
                <label className="inline-flex items-center gap-2 text-sm"><input type="checkbox" checked={background === "transparent"} onChange={(e) => setBackground(e.target.checked ? "transparent" : "#f97316")} /> Transparent</label>
              </div>
            </Field>
            <label className="inline-flex items-center gap-2 pt-6 text-sm"><input type="checkbox" checked={rounded} onChange={(e) => setRounded(e.target.checked)} /> Rounded corners</label>
          </div>
        </div>
        <div className="flex flex-col items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {preview ? <img src={preview} alt="Favicon preview" width={96} height={96} className="tm-preview-img" /> : <div className="h-24 w-24 rounded-xl border border-dashed border-slate-500" />}
          <div className="flex items-end gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {preview ? [16, 32, 48].map((s) => <img key={s} src={preview} alt="" width={s} height={s} />) : null}
          </div>
        </div>
      </div>
      <button type="button" className="btn" onClick={generate} disabled={mode === "image" && !image}>Download favicon package (.zip)</button>
      <div>
        <div className="mb-2 flex items-center justify-between"><span className="tm-label">Add to your &lt;head&gt;</span><CopyButton value={HTML} /></div>
        <textarea className="input tm-mono" rows={5} value={HTML} readOnly />
      </div>
    </ToolFrame>
  );
}
