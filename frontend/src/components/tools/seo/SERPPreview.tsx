"use client";

import { useEffect, useState } from "react";
import ToolFrame, { Field } from "@/components/tools/common/ToolFrame";

// Google truncates by pixel width (~580px title, ~920px description on desktop). Approximate with a canvas.
let measureCtx: CanvasRenderingContext2D | null = null;
function textWidth(text: string, font: string) {
  if (typeof document === "undefined") return text.length * 8;
  measureCtx ??= document.createElement("canvas").getContext("2d");
  if (!measureCtx) return text.length * 8;
  measureCtx.font = font;
  return measureCtx.measureText(text).width;
}

function truncate(text: string, maxPx: number, font: string) {
  if (textWidth(text, font) <= maxPx) return { text, cut: false };
  let lo = 0;
  let hi = text.length;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (textWidth(`${text.slice(0, mid)}…`, font) <= maxPx) lo = mid;
    else hi = mid - 1;
  }
  return { text: `${text.slice(0, lo).trimEnd()}…`, cut: true };
}

const TITLE_FONT = "20px Arial";
const DESC_FONT = "14px Arial";

export default function SERPPreview() {
  const [title, setTitle] = useState("Free Online PDF, Image & Video Tools | Toolmitra");
  const [url, setUrl] = useState("https://toolmitra.com/tools/merge-pdf/");
  const [description, setDescription] = useState(
    "Merge, compress, convert and edit PDFs, images and videos for free. No sign-up, no watermark — most tools run right in your browser."
  );
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  // pixel widths need a canvas, which only exists in the browser; measuring during the
  // server render gave different numbers and caused a hydration error
  const [measured, setMeasured] = useState(false);
  useEffect(() => setMeasured(true), []);

  const titleMax = device === "desktop" ? 580 : 500;
  const descMax = device === "desktop" ? 920 : 680;
  const t = measured ? truncate(title, titleMax, TITLE_FONT) : { text: title, cut: false };
  const d = measured ? truncate(description, descMax, DESC_FONT) : { text: description, cut: false };
  const titlePx = measured ? Math.round(textWidth(title, TITLE_FONT)) : 0;
  const descPx = measured ? Math.round(textWidth(description, DESC_FONT)) : 0;

  let crumbs = url;
  try {
    const u = new URL(url);
    crumbs = [u.hostname, ...u.pathname.split("/").filter(Boolean)].join(" › ");
  } catch {
    // keep raw
  }

  const meter = (px: number, max: number) => (
    <div className="tm-progress mt-1"><div className="tm-progress__bar" style={{ width: `${Math.min(100, (px / max) * 100)}%`, background: px > max ? "#ef4444" : "#22c55e" }} /></div>
  );

  return (
    <ToolFrame title="Google SERP Preview" description="See how your page title and meta description will look in Google search results on desktop and mobile, with pixel-accurate truncation.">
      <div className="space-y-4">
        <Field label={`Title — ${title.length} chars · ${titlePx}/${titleMax}px`}>
          <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} />
          {meter(titlePx, titleMax)}
        </Field>
        <Field label="URL">
          <input className="input" value={url} onChange={(e) => setUrl(e.target.value)} />
        </Field>
        <Field label={`Meta description — ${description.length} chars · ${descPx}/${descMax}px`}>
          <textarea className="input" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
          {meter(descPx, descMax)}
        </Field>
      </div>
      <div className="tm-segmented" role="group">
        <button type="button" aria-pressed={device === "desktop"} onClick={() => setDevice("desktop")}>Desktop</button>
        <button type="button" aria-pressed={device === "mobile"} onClick={() => setDevice("mobile")}>Mobile</button>
      </div>
      <div className="rounded-2xl bg-white p-5" style={{ maxWidth: device === "desktop" ? 652 : 400, fontFamily: "Arial, sans-serif" }}>
        <div style={{ fontSize: 14, color: "#202124", lineHeight: "20px" }}>{crumbs}</div>
        <div style={{ fontSize: 20, color: "#1a0dab", lineHeight: "26px", marginTop: 4 }}>{t.text || "Page title"}</div>
        <div style={{ fontSize: 14, color: "#4d5156", lineHeight: "22px", marginTop: 4 }}>{d.text || "Meta description"}</div>
      </div>
      {!measured ? null : t.cut || d.cut ? <p className="tm-error">{t.cut ? "Title" : "Description"}{t.cut && d.cut ? " and description are" : " is"} likely to be cut off.</p> : <p className="tm-success">Both fit without truncation.</p>}
    </ToolFrame>
  );
}
