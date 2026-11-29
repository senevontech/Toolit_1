"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import CopyButton from "@/components/tools/common/CopyButton";
import FileDropZone from "@/components/tools/common/FileDropZone";
import ToolFrame from "@/components/tools/common/ToolFrame";
import { loadImageFile } from "@/lib/imageProcessing";

const hex = (r: number, g: number, b: number) => `#${[r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("")}`.toUpperCase();

/** Simple palette extraction: quantise to 4 bits per channel and take the most common buckets. */
function palette(data: Uint8ClampedArray, count: number) {
  const buckets = new Map<number, { n: number; r: number; g: number; b: number }>();
  for (let i = 0; i < data.length; i += 16) {
    if (data[i + 3] < 128) continue;
    const key = ((data[i] >> 4) << 8) | ((data[i + 1] >> 4) << 4) | (data[i + 2] >> 4);
    const b = buckets.get(key) ?? { n: 0, r: 0, g: 0, b: 0 };
    b.n += 1;
    b.r += data[i];
    b.g += data[i + 1];
    b.b += data[i + 2];
    buckets.set(key, b);
  }
  const sorted = [...buckets.values()].sort((a, b) => b.n - a.n);
  const picked: string[] = [];
  for (const b of sorted) {
    const [r, g, bl] = [b.r / b.n, b.g / b.n, b.b / b.n].map(Math.round);
    // skip colours too close to one already picked
    if (picked.some((p) => {
      const pr = parseInt(p.slice(1, 3), 16), pg = parseInt(p.slice(3, 5), 16), pb = parseInt(p.slice(5, 7), 16);
      return Math.abs(pr - r) + Math.abs(pg - g) + Math.abs(pb - bl) < 60;
    })) continue;
    picked.push(hex(r, g, bl));
    if (picked.length >= count) break;
  }
  return picked;
}

export default function ImageColorPicker() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [picked, setPicked] = useState<{ hex: string; rgb: string } | null>(null);
  const [hover, setHover] = useState<string>("");
  const [colors, setColors] = useState<string[]>([]);
  const [history, setHistory] = useState<string[]>([]);

  useEffect(() => {
    if (!img || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const scale = Math.min(1, 900 / img.width);
    canvas.width = Math.round(img.width * scale);
    canvas.height = Math.round(img.height * scale);
    const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    setColors(palette(ctx.getImageData(0, 0, canvas.width, canvas.height).data, 8));
  }, [img]);

  const colorAt = (e: MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const x = Math.floor(((e.clientX - rect.left) / rect.width) * canvas.width);
    const y = Math.floor(((e.clientY - rect.top) / rect.height) * canvas.height);
    const [r, g, b] = canvas.getContext("2d")!.getImageData(x, y, 1, 1).data;
    return { hex: hex(r, g, b), rgb: `rgb(${r}, ${g}, ${b})` };
  };

  return (
    <ToolFrame title="Color Picker from Image" description="Click anywhere on an image to get its exact HEX and RGB colour, and extract the dominant colour palette.">
      {!img ? (
        <FileDropZone accept="image/*" onFiles={async ([f]) => setImg(await loadImageFile(f))} hint="JPG, PNG, WebP, GIF" />
      ) : (
        <>
          <canvas
            ref={canvasRef}
            className="mx-auto block max-w-full rounded-lg"
            style={{ cursor: "crosshair" }}
            onMouseMove={(e) => setHover(colorAt(e).hex)}
            onMouseLeave={() => setHover("")}
            onClick={(e) => {
              const c = colorAt(e);
              setPicked(c);
              setHistory((h) => [c.hex, ...h.filter((x) => x !== c.hex)].slice(0, 12));
            }}
          />
          <div className="flex flex-wrap items-center gap-4">
            {hover ? <span className="inline-flex items-center gap-2 text-sm"><span className="h-5 w-5 rounded" style={{ background: hover }} /> {hover}</span> : <span className="text-sm text-slate-400">Hover over the image…</span>}
            <button type="button" className="btn-ghost btn-sm" onClick={() => { setImg(null); setPicked(null); setColors([]); }}>Choose another image</button>
          </div>
          {picked ? (
            <div className="tm-file-row">
              <span className="h-12 w-12 shrink-0 rounded-xl" style={{ background: picked.hex }} />
              <div className="flex-1 space-y-1">
                <div className="flex items-center gap-2"><code className="tm-mono">{picked.hex}</code><CopyButton value={picked.hex} /></div>
                <div className="flex items-center gap-2"><code className="tm-mono">{picked.rgb}</code><CopyButton value={picked.rgb} /></div>
              </div>
            </div>
          ) : null}
          {colors.length ? (
            <div>
              <p className="tm-label">Dominant colours</p>
              <div className="flex flex-wrap gap-2">
                {colors.map((c) => (
                  <button key={c} type="button" title={`Copy ${c}`} onClick={() => navigator.clipboard?.writeText(c)} className="flex flex-col items-center gap-1 text-xs">
                    <span className="h-12 w-12 rounded-xl" style={{ background: c }} />
                    {c}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
          {history.length > 1 ? (
            <div>
              <p className="tm-label">Picked</p>
              <div className="flex flex-wrap gap-2">{history.map((c) => <span key={c} className="h-7 w-7 rounded" style={{ background: c }} title={c} />)}</div>
            </div>
          ) : null}
        </>
      )}
    </ToolFrame>
  );
}
