"use client";

import { useEffect, useRef, useState } from "react";
import FileDropZone from "@/components/tools/common/FileDropZone";
import ToolFrame, { Field } from "@/components/tools/common/ToolFrame";
import { downloadFile } from "@/lib/downloadUtils";
import { loadImageFile } from "@/lib/imageProcessing";

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number) {
  const lines: string[] = [];
  for (const paragraph of text.split("\n")) {
    let line = "";
    for (const word of paragraph.split(" ")) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line);
        line = word;
      } else line = test;
    }
    lines.push(line);
  }
  return lines;
}

export default function MemeGenerator() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [top, setTop] = useState("WHEN THE PDF");
  const [bottom, setBottom] = useState("FINALLY MERGES");
  const [size, setSize] = useState(10);
  const [color, setColor] = useState("#ffffff");
  const [stroke, setStroke] = useState("#000000");
  const [uppercase, setUppercase] = useState(true);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !img) return;
    const scale = Math.min(1, 1200 / img.width);
    canvas.width = Math.round(img.width * scale);
    canvas.height = Math.round(img.height * scale);
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const fontSize = Math.round((canvas.width * size) / 100);
    ctx.font = `900 ${fontSize}px Impact, "Anton", "Arial Black", sans-serif`;
    ctx.textAlign = "center";
    ctx.fillStyle = color;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = Math.max(2, fontSize / 12);
    ctx.lineJoin = "round";
    const draw = (text: string, position: "top" | "bottom") => {
      if (!text.trim()) return;
      const lines = wrapLines(ctx, uppercase ? text.toUpperCase() : text, canvas.width * 0.92);
      const lineHeight = fontSize * 1.1;
      const startY = position === "top" ? fontSize * 1.05 : canvas.height - lineHeight * (lines.length - 1) - fontSize * 0.35;
      lines.forEach((line, i) => {
        const y = startY + i * lineHeight;
        ctx.strokeText(line, canvas.width / 2, y);
        ctx.fillText(line, canvas.width / 2, y);
      });
    };
    draw(top, "top");
    draw(bottom, "bottom");
  }, [img, top, bottom, size, color, stroke, uppercase]);

  const download = () =>
    canvasRef.current?.toBlob((b) => b && downloadFile(new File([b], "meme.jpg", { type: "image/jpeg" })), "image/jpeg", 0.92);

  return (
    <ToolFrame title="Meme Generator" description="Add classic top and bottom meme text to any image, then download and share.">
      {!img ? (
        <FileDropZone accept="image/*" onFiles={async ([f]) => setImg(await loadImageFile(f))} hint="Upload any photo or reaction image" />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          <canvas ref={canvasRef} className="mx-auto block max-w-full rounded-lg" />
          <div className="space-y-4">
            <Field label="Top text"><textarea className="input" rows={2} value={top} onChange={(e) => setTop(e.target.value)} /></Field>
            <Field label="Bottom text"><textarea className="input" rows={2} value={bottom} onChange={(e) => setBottom(e.target.value)} /></Field>
            <Field label={`Text size: ${size}`}><input type="range" min={4} max={20} value={size} onChange={(e) => setSize(Number(e.target.value))} className="w-full" /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Text colour"><input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="h-10 w-full cursor-pointer rounded" /></Field>
              <Field label="Outline"><input type="color" value={stroke} onChange={(e) => setStroke(e.target.value)} className="h-10 w-full cursor-pointer rounded" /></Field>
            </div>
            <label className="inline-flex items-center gap-2 text-sm"><input type="checkbox" checked={uppercase} onChange={(e) => setUppercase(e.target.checked)} /> ALL CAPS</label>
            <div className="flex gap-3">
              <button type="button" className="btn" onClick={download}>Download meme</button>
              <button type="button" className="btn-ghost btn-sm" onClick={() => setImg(null)}>New image</button>
            </div>
          </div>
        </div>
      )}
    </ToolFrame>
  );
}
