"use client";

import { useEffect, useRef, useState } from "react";
import FileDropZone from "@/components/tools/common/FileDropZone";
import ToolFrame, { Field } from "@/components/tools/common/ToolFrame";
import { downloadFile } from "@/lib/downloadUtils";
import { loadImageFile } from "@/lib/imageProcessing";

type Cell = { x: number; y: number; w: number; h: number };
type Layout = { id: string; label: string; count: number; cells: Cell[] };

// cells are fractions of the canvas
const LAYOUTS: Layout[] = [
  { id: "2h", label: "2 side by side", count: 2, cells: [{ x: 0, y: 0, w: 0.5, h: 1 }, { x: 0.5, y: 0, w: 0.5, h: 1 }] },
  { id: "2v", label: "2 stacked", count: 2, cells: [{ x: 0, y: 0, w: 1, h: 0.5 }, { x: 0, y: 0.5, w: 1, h: 0.5 }] },
  { id: "3a", label: "1 big + 2", count: 3, cells: [{ x: 0, y: 0, w: 0.6, h: 1 }, { x: 0.6, y: 0, w: 0.4, h: 0.5 }, { x: 0.6, y: 0.5, w: 0.4, h: 0.5 }] },
  { id: "3h", label: "3 columns", count: 3, cells: [0, 1, 2].map((i) => ({ x: i / 3, y: 0, w: 1 / 3, h: 1 })) },
  { id: "4", label: "2 × 2 grid", count: 4, cells: [0, 1, 2, 3].map((i) => ({ x: (i % 2) / 2, y: Math.floor(i / 2) / 2, w: 0.5, h: 0.5 })) },
  { id: "6", label: "3 × 2 grid", count: 6, cells: [0, 1, 2, 3, 4, 5].map((i) => ({ x: (i % 3) / 3, y: Math.floor(i / 3) / 2, w: 1 / 3, h: 0.5 })) },
  { id: "9", label: "3 × 3 grid", count: 9, cells: Array.from({ length: 9 }, (_, i) => ({ x: (i % 3) / 3, y: Math.floor(i / 3) / 3, w: 1 / 3, h: 1 / 3 })) },
];

const SIZES: Array<[string, number, number]> = [
  ["Square 1080×1080", 1080, 1080],
  ["Portrait 1080×1350", 1080, 1350],
  ["Story 1080×1920", 1080, 1920],
  ["Landscape 1920×1080", 1920, 1080],
];

/** draws an image to cover the cell (like CSS object-fit: cover) */
function drawCover(ctx: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number) {
  const scale = Math.max(w / img.width, h / img.height);
  const sw = w / scale;
  const sh = h / scale;
  ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, w, h);
}

export default function CollageMaker() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [images, setImages] = useState<HTMLImageElement[]>([]);
  const [layoutId, setLayoutId] = useState("4");
  const [sizeIdx, setSizeIdx] = useState(0);
  const [gap, setGap] = useState(12);
  const [radius, setRadius] = useState(12);
  const [background, setBackground] = useState("#ffffff");

  const layout = LAYOUTS.find((l) => l.id === layoutId)!;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const [, W, H] = SIZES[sizeIdx];
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, W, H);
    layout.cells.forEach((c, i) => {
      const x = c.x * W + gap;
      const y = c.y * H + gap;
      const w = c.w * W - gap * (c.x + c.w >= 0.999 ? 2 : 1);
      const h = c.h * H - gap * (c.y + c.h >= 0.999 ? 2 : 1);
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, radius);
      ctx.clip();
      const img = images[i];
      if (img) drawCover(ctx, img, x, y, w, h);
      else {
        ctx.fillStyle = "rgba(148,163,184,0.25)";
        ctx.fillRect(x, y, w, h);
        ctx.fillStyle = "rgba(100,116,139,0.9)";
        ctx.font = `bold ${Math.round(Math.min(w, h) / 6)}px system-ui`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(i + 1), x + w / 2, y + h / 2);
      }
      ctx.restore();
    });
  }, [images, layout, sizeIdx, gap, radius, background]);

  const addFiles = async (files: File[]) => {
    const loaded = await Promise.all(files.map(loadImageFile));
    setImages((prev) => [...prev, ...loaded].slice(0, 9));
  };

  const download = () =>
    canvasRef.current?.toBlob((b) => b && downloadFile(new File([b], "collage.jpg", { type: "image/jpeg" })), "image/jpeg", 0.92);

  return (
    <ToolFrame title="Collage Maker" description="Combine up to 9 photos into a grid collage for Instagram posts, stories or WhatsApp status.">
      <div className="tm-chip-row">
        {LAYOUTS.map((l) => (
          <button key={l.id} type="button" className="tm-chip" style={l.id === layoutId ? { borderColor: "#f97316", color: "#f97316" } : undefined} onClick={() => setLayoutId(l.id)}>{l.label}</button>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <canvas ref={canvasRef} className="mx-auto block max-h-[70vh] max-w-full rounded-lg" />
        <div className="space-y-4">
          <FileDropZone accept="image/*" multiple onFiles={addFiles} hint={`${images.length}/${layout.count} photos added`} />
          {images.length ? <button type="button" className="btn-ghost btn-sm" onClick={() => setImages([])}>Remove all photos</button> : null}
          <Field label="Canvas size">
            <select className="input" value={sizeIdx} onChange={(e) => setSizeIdx(Number(e.target.value))}>
              {SIZES.map(([label], i) => <option key={label} value={i}>{label}</option>)}
            </select>
          </Field>
          <Field label={`Spacing: ${gap}px`}><input type="range" min={0} max={60} value={gap} onChange={(e) => setGap(Number(e.target.value))} className="w-full" /></Field>
          <Field label={`Corner radius: ${radius}px`}><input type="range" min={0} max={80} value={radius} onChange={(e) => setRadius(Number(e.target.value))} className="w-full" /></Field>
          <Field label="Background"><input type="color" value={background} onChange={(e) => setBackground(e.target.value)} className="h-10 w-full cursor-pointer rounded" /></Field>
          <button type="button" className="btn w-full" onClick={download} disabled={!images.length}>Download collage</button>
        </div>
      </div>
    </ToolFrame>
  );
}
