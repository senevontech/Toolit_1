"use client";

import { useState } from "react";
import ImageFieldNote from "./ImageFieldNote";
import ImageUploadToolShell from "./ImageUploadToolShell";
import { canvasToFile, createCanvas, loadImageFile, renameWithSuffix } from "@/lib/imageProcessing";

type Mode = "ai" | "plain";
type Output = "png" | "white" | "custom";

const TRANSFORMERS_CDN = "https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1";

// The AI model (~25 MB) is downloaded once on first use and cached by the browser.
type Segmenter = (input: string) => Promise<Array<{ toCanvas: () => HTMLCanvasElement | OffscreenCanvas }>>;
let segmenterPromise: Promise<Segmenter> | null = null;

function loadSegmenter(onStatus: (message: string) => void): Promise<Segmenter> {
  if (!segmenterPromise) {
    segmenterPromise = (async () => {
      onStatus("Downloading AI model (first time only)…");
      // Loaded from a pinned CDN build at runtime: Next 14's webpack cannot bundle onnxruntime-web's ESM worker,
      // and this keeps ~1 MB of JS out of the main bundle for users who never open this tool.
      const { pipeline, env } = (await import(
        /* webpackIgnore: true */ TRANSFORMERS_CDN
      )) as typeof import("@huggingface/transformers");
      env.allowLocalModels = false;
      const segmenter = await pipeline("background-removal", "Xenova/modnet", {
        progress_callback: (event: { status?: string; progress?: number }) => {
          if (event.status === "progress" && typeof event.progress === "number") {
            onStatus(`Downloading AI model… ${Math.round(event.progress)}%`);
          }
        },
      });
      return segmenter as unknown as Segmenter;
    })().catch((error) => {
      segmenterPromise = null;
      throw error;
    });
  }
  return segmenterPromise;
}

/** Removes a plain background by flood-filling from the image border (keeps holes inside the subject intact). */
function removePlainBackground(imageData: ImageData, tolerance: number) {
  const { width, height, data } = imageData;
  const corners = [0, width - 1, (height - 1) * width, height * width - 1];
  const bg = [0, 1, 2].map((c) => corners.reduce((sum, p) => sum + data[p * 4 + c], 0) / corners.length);

  const distance = (p: number) =>
    Math.sqrt((data[p * 4] - bg[0]) ** 2 + (data[p * 4 + 1] - bg[1]) ** 2 + (data[p * 4 + 2] - bg[2]) ** 2);

  const visited = new Uint8Array(width * height);
  const stack: number[] = [];
  for (let x = 0; x < width; x += 1) stack.push(x, (height - 1) * width + x);
  for (let y = 0; y < height; y += 1) stack.push(y * width, y * width + width - 1);

  const soft = tolerance * 1.6;
  while (stack.length) {
    const p = stack.pop()!;
    if (visited[p]) continue;
    visited[p] = 1;
    const d = distance(p);
    if (d > soft) continue;
    // fully transparent inside tolerance, feathered between tolerance and soft edge
    data[p * 4 + 3] = d <= tolerance ? 0 : Math.round(((d - tolerance) / (soft - tolerance)) * data[p * 4 + 3]);
    if (d > tolerance) continue;
    const x = p % width;
    if (x > 0) stack.push(p - 1);
    if (x < width - 1) stack.push(p + 1);
    if (p >= width) stack.push(p - width);
    if (p < width * (height - 1)) stack.push(p + width);
  }
}

export default function BackgroundRemover() {
  const [mode, setMode] = useState<Mode>("ai");
  const [output, setOutput] = useState<Output>("png");
  const [customColor, setCustomColor] = useState("#2563eb");
  const [tolerance, setTolerance] = useState(40);
  const [status, setStatus] = useState("");

  return (
    <ImageUploadToolShell
      title="Background Remover"
      description="Remove the background from photos automatically with AI — right in your browser. Download a transparent PNG or put the subject on a new colour."
      actionLabel="Remove Background"
      settingsTitle="Removal Settings"
      note={
        status ||
        (mode === "ai"
          ? "AI mode works best on people, portraits and pets. The model downloads once (~25 MB) and then works offline."
          : "Plain-background mode is instant and works best on product shots against a solid white or coloured backdrop.")
      }
      resultTitle="Background removed"
      processImage={async (file) => {
        const image = await loadImageFile(file);
        const { canvas: cutout, context: cutoutCtx } = createCanvas(image.width, image.height);

        if (mode === "ai") {
          const segmenter = await loadSegmenter(setStatus);
          setStatus("Removing background…");
          const url = URL.createObjectURL(file);
          try {
            const [result] = await segmenter(url);
            cutoutCtx.drawImage(result.toCanvas() as CanvasImageSource, 0, 0, image.width, image.height);
          } finally {
            URL.revokeObjectURL(url);
            setStatus("");
          }
        } else {
          cutoutCtx.drawImage(image, 0, 0);
          const imageData = cutoutCtx.getImageData(0, 0, image.width, image.height);
          removePlainBackground(imageData, tolerance);
          cutoutCtx.putImageData(imageData, 0, 0);
        }

        if (output === "png") {
          return {
            file: await canvasToFile(cutout, { fileName: renameWithSuffix(file.name, "no-bg", "png"), type: "image/png" }),
            summary: "Transparent PNG ready.",
          };
        }

        const { canvas: final, context } = createCanvas(image.width, image.height);
        context.fillStyle = output === "white" ? "#ffffff" : customColor;
        context.fillRect(0, 0, image.width, image.height);
        context.drawImage(cutout, 0, 0);
        return {
          file: await canvasToFile(final, {
            fileName: renameWithSuffix(file.name, "new-bg", "jpg"),
            type: "image/jpeg",
            quality: 0.92,
          }),
          summary: "Background replaced.",
        };
      }}
      settings={
        <>
          <ImageFieldNote label="Method" help="AI handles complex scenes; plain mode is instant for solid backdrops.">
            <select className="input default:bg-transparent" value={mode} onChange={(e) => setMode(e.target.value as Mode)}>
              <option value="ai">AI (people, portraits, pets)</option>
              <option value="plain">Plain / solid background (instant)</option>
            </select>
          </ImageFieldNote>
          {mode === "plain" ? (
            <ImageFieldNote label={`Tolerance: ${tolerance}`} help="Increase if some background remains; decrease if the subject edges get eaten.">
              <input type="range" min={10} max={120} value={tolerance} onChange={(e) => setTolerance(Number(e.target.value))} className="w-full" />
            </ImageFieldNote>
          ) : null}
          <ImageFieldNote label="Output" help="Transparent PNG keeps the cut-out; or fill with a solid colour.">
            <select className="input default:bg-transparent" value={output} onChange={(e) => setOutput(e.target.value as Output)}>
              <option value="png">Transparent PNG</option>
              <option value="white">White background (JPG)</option>
              <option value="custom">Custom colour (JPG)</option>
            </select>
          </ImageFieldNote>
          {output === "custom" ? (
            <ImageFieldNote label="Background colour" help="Pick any colour, e.g. blue for ID photos.">
              <input type="color" value={customColor} onChange={(e) => setCustomColor(e.target.value)} className="h-10 w-20 cursor-pointer rounded" />
            </ImageFieldNote>
          ) : null}
        </>
      }
    />
  );
}
