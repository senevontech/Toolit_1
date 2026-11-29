"use client";

import { useState } from "react";
import ImageFieldNote from "./ImageFieldNote";
import ImageUploadToolShell from "./ImageUploadToolShell";
import { canvasToFile, createCanvas, loadImageFile, renameWithSuffix } from "@/lib/imageProcessing";

export default function RotateFlipImage() {
  const [angle, setAngle] = useState(90);
  const [flipH, setFlipH] = useState(false);
  const [flipV, setFlipV] = useState(false);
  const [background, setBackground] = useState("transparent");

  return (
    <ImageUploadToolShell
      title="Rotate & Flip Image"
      description="Rotate photos by 90°, 180° or any custom angle, and mirror them horizontally or vertically."
      actionLabel="Apply"
      settingsTitle="Transform"
      note="Custom angles enlarge the canvas to fit the rotated image. Choose a fill colour or keep it transparent (PNG)."
      resultTitle="Transformed image"
      processImage={async (file) => {
        const image = await loadImageFile(file);
        const rad = (angle * Math.PI) / 180;
        const sin = Math.abs(Math.sin(rad));
        const cos = Math.abs(Math.cos(rad));
        const w = Math.round(image.width * cos + image.height * sin);
        const h = Math.round(image.width * sin + image.height * cos);
        const { canvas, context } = createCanvas(w, h);
        const transparent = background === "transparent";
        if (!transparent) {
          context.fillStyle = background;
          context.fillRect(0, 0, w, h);
        }
        context.translate(w / 2, h / 2);
        context.rotate(rad);
        context.scale(flipH ? -1 : 1, flipV ? -1 : 1);
        context.drawImage(image, -image.width / 2, -image.height / 2);
        const keepPng = transparent || file.type === "image/png";
        const type = keepPng ? "image/png" : file.type === "image/webp" ? "image/webp" : "image/jpeg";
        const ext = type.split("/")[1].replace("jpeg", "jpg");
        return {
          file: await canvasToFile(canvas, { fileName: renameWithSuffix(file.name, "rotated", ext), type, quality: 0.92 }),
          summary: `Rotated ${angle}°${flipH ? ", flipped horizontally" : ""}${flipV ? ", flipped vertically" : ""}.`,
        };
      }}
      settings={
        <>
          <ImageFieldNote label={`Rotation: ${angle}°`} help="Use the quick buttons or drag for any angle.">
            <div className="mb-2 flex flex-wrap gap-2">
              {[0, 90, 180, 270].map((a) => (
                <button key={a} type="button" className="btn-outline btn-sm" onClick={() => setAngle(a)}>{a}°</button>
              ))}
            </div>
            <input type="range" min={-180} max={360} value={angle} onChange={(e) => setAngle(Number(e.target.value))} className="w-full" />
          </ImageFieldNote>
          <ImageFieldNote label="Mirror" help="Flip the image like a reflection.">
            <div className="flex gap-4 text-sm">
              <label className="inline-flex items-center gap-2"><input type="checkbox" checked={flipH} onChange={(e) => setFlipH(e.target.checked)} /> Horizontal</label>
              <label className="inline-flex items-center gap-2"><input type="checkbox" checked={flipV} onChange={(e) => setFlipV(e.target.checked)} /> Vertical</label>
            </div>
          </ImageFieldNote>
          <ImageFieldNote label="Empty-area fill" help="Only visible with angles that are not multiples of 90°.">
            <select className="input" value={background} onChange={(e) => setBackground(e.target.value)}>
              <option value="transparent">Transparent (PNG)</option>
              <option value="#ffffff">White</option>
              <option value="#000000">Black</option>
            </select>
          </ImageFieldNote>
        </>
      }
    />
  );
}
