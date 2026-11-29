"use client";

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import FileDropZone from "@/components/tools/common/FileDropZone";
import ToolFrame from "@/components/tools/common/ToolFrame";
import { downloadFile } from "@/lib/downloadUtils";
import { useObjectUrl } from "@/lib/useObjectUrl";
import { canvasToFile, createCanvas, loadImageFile, renameWithSuffix } from "@/lib/imageProcessing";

type Rect = { x: number; y: number; w: number; h: number };
const ASPECTS: Array<[string, number | null]> = [
  ["Free", null],
  ["1:1", 1],
  ["4:3", 4 / 3],
  ["3:4", 3 / 4],
  ["16:9", 16 / 9],
  ["9:16", 9 / 16],
  ["3.5:4.5 (passport)", 3.5 / 4.5],
];

export default function CropImage() {
  const [file, setFile] = useState<File | null>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [rect, setRect] = useState<Rect>({ x: 0, y: 0, w: 0, h: 0 });
  const [aspect, setAspect] = useState<number | null>(null);
  const [format, setFormat] = useState<"image/png" | "image/jpeg" | "image/webp">("image/jpeg");
  const boxRef = useRef<HTMLDivElement>(null);
  // own preview URL: loadImageFile revokes the one it creates
  const previewUrl = useObjectUrl(file);
  const drag = useRef<{ mode: "move" | "new"; startX: number; startY: number; orig: Rect } | null>(null);

  useEffect(() => {
    if (!file) return;
    let cancelled = false;
    void loadImageFile(file).then((image) => {
      if (cancelled) return;
      setImg(image);
      setRect({ x: Math.round(image.width * 0.1), y: Math.round(image.height * 0.1), w: Math.round(image.width * 0.8), h: Math.round(image.height * 0.8) });
      setFormat(file.type === "image/png" ? "image/png" : file.type === "image/webp" ? "image/webp" : "image/jpeg");
    });
    return () => {
      cancelled = true;
    };
  }, [file]);

  const applyAspect = (ratio: number | null) => {
    setAspect(ratio);
    if (!img || !ratio) return;
    let w = img.width;
    let h = w / ratio;
    if (h > img.height) {
      h = img.height;
      w = h * ratio;
    }
    setRect({ x: Math.round((img.width - w) / 2), y: Math.round((img.height - h) / 2), w: Math.round(w), h: Math.round(h) });
  };

  const toImageCoords = (e: ReactPointerEvent) => {
    const box = boxRef.current!.getBoundingClientRect();
    const scale = img!.width / box.width;
    return { x: (e.clientX - box.left) * scale, y: (e.clientY - box.top) * scale };
  };

  const clampRect = (r: Rect): Rect => {
    const w = Math.max(1, Math.min(r.w, img!.width));
    const h = Math.max(1, Math.min(r.h, img!.height));
    return { w: Math.round(w), h: Math.round(h), x: Math.round(Math.min(Math.max(0, r.x), img!.width - w)), y: Math.round(Math.min(Math.max(0, r.y), img!.height - h)) };
  };

  const onPointerDown = (e: ReactPointerEvent) => {
    if (!img) return;
    const p = toImageCoords(e);
    const inside = p.x >= rect.x && p.x <= rect.x + rect.w && p.y >= rect.y && p.y <= rect.y + rect.h;
    drag.current = { mode: inside ? "move" : "new", startX: p.x, startY: p.y, orig: rect };
    (e.target as Element).setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: ReactPointerEvent) => {
    if (!drag.current || !img) return;
    const p = toImageCoords(e);
    const { mode, startX, startY, orig } = drag.current;
    if (mode === "move") {
      setRect(clampRect({ ...orig, x: orig.x + p.x - startX, y: orig.y + p.y - startY }));
      return;
    }
    let w = Math.abs(p.x - startX);
    let h = Math.abs(p.y - startY);
    if (aspect) h = w / aspect;
    const x = p.x < startX ? startX - w : startX;
    const y = p.y < startY && !aspect ? startY - h : aspect && p.y < startY ? startY - h : startY;
    setRect(clampRect({ x, y, w, h }));
  };

  const crop = async () => {
    if (!img || !file) return;
    const { canvas, context } = createCanvas(rect.w, rect.h);
    if (format === "image/jpeg") {
      context.fillStyle = "#fff";
      context.fillRect(0, 0, rect.w, rect.h);
    }
    context.drawImage(img, rect.x, rect.y, rect.w, rect.h, 0, 0, rect.w, rect.h);
    const ext = format.split("/")[1].replace("jpeg", "jpg");
    downloadFile(await canvasToFile(canvas, { fileName: renameWithSuffix(file.name, "cropped", ext), type: format, quality: 0.92 }));
  };

  const pct = (v: number, total: number) => `${(v / total) * 100}%`;

  return (
    <ToolFrame title="Crop Image" description="Crop photos to any size or aspect ratio — 1:1 for Instagram, 16:9 for YouTube, passport size and more. Drag on the image to select.">
      {!img ? (
        <FileDropZone accept="image/*" onFiles={([f]) => setFile(f)} hint="JPG, PNG, WebP, GIF" />
      ) : (
        <>
          <div className="tm-chip-row">
            {ASPECTS.map(([label, ratio]) => (
              <button key={label} type="button" className="tm-chip" style={aspect === ratio ? { borderColor: "#f97316", color: "#f97316" } : undefined} onClick={() => applyAspect(ratio)}>{label}</button>
            ))}
          </div>
          <div
            ref={boxRef}
            className="relative mx-auto select-none touch-none"
            style={{ maxWidth: "100%", width: Math.min(img.width, 900), aspectRatio: `${img.width} / ${img.height}`, cursor: "crosshair" }}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={() => (drag.current = null)}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={previewUrl} alt="Image to crop" className="h-full w-full rounded-lg" draggable={false} />
            <div
              className="absolute"
              style={{
                left: pct(rect.x, img.width),
                top: pct(rect.y, img.height),
                width: pct(rect.w, img.width),
                height: pct(rect.h, img.height),
                border: "2px solid #f97316",
                boxShadow: "0 0 0 9999px rgba(0,0,0,0.55)",
                cursor: "move",
              }}
            />
          </div>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {(["x", "y", "w", "h"] as const).map((k) => (
              <label key={k} className="block">
                <span className="tm-label">{{ x: "Left", y: "Top", w: "Width", h: "Height" }[k]} (px)</span>
                <input
                  className="input"
                  type="number"
                  value={rect[k]}
                  onChange={(e) => {
                    const n = Number(e.target.value) || 0;
                    const next = { ...rect, [k]: n };
                    if (aspect && k === "w") next.h = n / aspect;
                    if (aspect && k === "h") next.w = n * aspect;
                    setRect(clampRect(next));
                  }}
                />
              </label>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <select className="input !w-auto" value={format} onChange={(e) => setFormat(e.target.value as typeof format)}>
              <option value="image/jpeg">JPG</option>
              <option value="image/png">PNG</option>
              <option value="image/webp">WebP</option>
            </select>
            <button type="button" className="btn" onClick={crop}>Crop &amp; Download</button>
            <button type="button" className="btn-ghost btn-sm" onClick={() => { setImg(null); setFile(null); }}>Choose another image</button>
          </div>
        </>
      )}
    </ToolFrame>
  );
}
