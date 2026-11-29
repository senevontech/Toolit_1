"use client";

/* Minimal typed wrapper around pdfjs-dist for rendering page previews. */

type PdfPage = {
  getViewport: (o: { scale: number }) => { width: number; height: number };
  render: (o: { canvasContext: CanvasRenderingContext2D; viewport: unknown }) => { promise: Promise<void> };
};
export type PdfDoc = { numPages: number; getPage: (n: number) => Promise<PdfPage>; destroy?: () => Promise<void> };

type PdfJs = {
  GlobalWorkerOptions: { workerSrc: string };
  version: string;
  getDocument: (src: { data: ArrayBuffer; password?: string }) => { promise: Promise<PdfDoc> };
};

let pdfjsPromise: Promise<PdfJs> | null = null;

export function loadPdfJs(): Promise<PdfJs> {
  pdfjsPromise ??= (import("pdfjs-dist/legacy/build/pdf.mjs") as unknown as Promise<PdfJs>).then((pdfjs) => {
    pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/legacy/build/pdf.worker.min.mjs`;
    return pdfjs;
  });
  return pdfjsPromise;
}

export async function openPdf(data: ArrayBuffer): Promise<PdfDoc> {
  const pdfjs = await loadPdfJs();
  // pdf.js transfers the buffer to its worker, so give it a copy
  return pdfjs.getDocument({ data: data.slice(0) }).promise;
}

/** Renders a page to a canvas whose width is `targetWidth` CSS pixels (2x for sharpness). */
export async function renderPage(doc: PdfDoc, pageNumber: number, targetWidth: number) {
  const page = await doc.getPage(pageNumber);
  const base = page.getViewport({ scale: 1 });
  const scale = (targetWidth / base.width) * 2;
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(viewport.width);
  canvas.height = Math.round(viewport.height);
  await page.render({ canvasContext: canvas.getContext("2d")!, viewport }).promise;
  return { canvas, width: base.width, height: base.height };
}
