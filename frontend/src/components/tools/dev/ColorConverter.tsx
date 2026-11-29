"use client";

import { useMemo, useState } from "react";
import CopyButton from "@/components/tools/common/CopyButton";
import ToolFrame from "@/components/tools/common/ToolFrame";

type RGB = { r: number; g: number; b: number; a: number };

const clamp = (v: number, min = 0, max = 255) => Math.min(max, Math.max(min, v));

export function parseColor(input: string): RGB | null {
  const s = input.trim().toLowerCase();
  let m = s.match(/^#?([0-9a-f]{3,8})$/);
  if (m) {
    let hex = m[1];
    if (hex.length === 3 || hex.length === 4) hex = [...hex].map((c) => c + c).join("");
    if (hex.length !== 6 && hex.length !== 8) return null;
    const n = parseInt(hex.slice(0, 6), 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255, a: hex.length === 8 ? parseInt(hex.slice(6), 16) / 255 : 1 };
  }
  m = s.match(/^rgba?\(\s*([\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)(?:[ ,/]+([\d.]+%?))?\s*\)$/);
  if (m) {
    const a = m[4] ? (m[4].endsWith("%") ? parseFloat(m[4]) / 100 : parseFloat(m[4])) : 1;
    return { r: clamp(+m[1]), g: clamp(+m[2]), b: clamp(+m[3]), a: clamp(a, 0, 1) };
  }
  m = s.match(/^hsla?\(\s*([\d.]+)(?:deg)?[ ,]+([\d.]+)%[ ,]+([\d.]+)%(?:[ ,/]+([\d.]+%?))?\s*\)$/);
  if (m) {
    const h = (+m[1] % 360) / 360, sat = +m[2] / 100, l = +m[3] / 100;
    const a = m[4] ? (m[4].endsWith("%") ? parseFloat(m[4]) / 100 : parseFloat(m[4])) : 1;
    const hue2rgb = (p: number, q: number, t: number) => {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    };
    if (sat === 0) return { r: l * 255, g: l * 255, b: l * 255, a };
    const q = l < 0.5 ? l * (1 + sat) : l + sat - l * sat;
    const p = 2 * l - q;
    return { r: hue2rgb(p, q, h + 1 / 3) * 255, g: hue2rgb(p, q, h) * 255, b: hue2rgb(p, q, h - 1 / 3) * 255, a };
  }
  return null;
}

function toHsl({ r, g, b }: RGB) {
  const rn = r / 255, gn = g / 255, bn = b / 255;
  const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  let h = 0, s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    h = max === rn ? (gn - bn) / d + (gn < bn ? 6 : 0) : max === gn ? (bn - rn) / d + 2 : (rn - gn) / d + 4;
    h /= 6;
  }
  return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
}

function toCmyk({ r, g, b }: RGB) {
  const k = 1 - Math.max(r, g, b) / 255;
  if (k === 1) return { c: 0, m: 0, y: 0, k: 100 };
  return {
    c: Math.round(((1 - r / 255 - k) / (1 - k)) * 100),
    m: Math.round(((1 - g / 255 - k) / (1 - k)) * 100),
    y: Math.round(((1 - b / 255 - k) / (1 - k)) * 100),
    k: Math.round(k * 100),
  };
}

function luminance({ r, g, b }: RGB) {
  const ch = (v: number) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b);
}

const hex2 = (v: number) => Math.round(v).toString(16).padStart(2, "0");

export default function ColorConverter() {
  const [input, setInput] = useState("#f97316");
  const color = useMemo(() => parseColor(input), [input]);

  const rows = color
    ? (() => {
        const { r, g, b, a } = color;
        const hsl = toHsl(color);
        const cmyk = toCmyk(color);
        const hex = `#${hex2(r)}${hex2(g)}${hex2(b)}${a < 1 ? hex2(a * 255) : ""}`.toUpperCase();
        return [
          ["HEX", hex],
          ["RGB", a < 1 ? `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${+a.toFixed(2)})` : `rgb(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)})`],
          ["HSL", a < 1 ? `hsla(${hsl.h}, ${hsl.s}%, ${hsl.l}%, ${+a.toFixed(2)})` : `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`],
          ["CMYK", `cmyk(${cmyk.c}%, ${cmyk.m}%, ${cmyk.y}%, ${cmyk.k}%)`],
        ];
      })()
    : [];

  const lum = color ? luminance(color) : 0;
  const contrastWhite = (1.05 / (lum + 0.05)).toFixed(2);
  const contrastBlack = ((lum + 0.05) / 0.05).toFixed(2);
  const pickerValue = color ? `#${hex2(color.r)}${hex2(color.g)}${hex2(color.b)}` : "#000000";

  return (
    <ToolFrame title="Color Converter" description="Convert colours between HEX, RGB, HSL and CMYK, and check text contrast against white and black.">
      <div className="flex flex-wrap items-center gap-4">
        <input type="color" value={pickerValue} onChange={(e) => setInput(e.target.value)} className="h-12 w-16 cursor-pointer rounded" aria-label="Pick a colour" />
        <input className="input tm-mono flex-1" value={input} onChange={(e) => setInput(e.target.value)} placeholder="#ff8800, rgb(255,136,0), hsl(32,100%,50%)" />
      </div>
      {!color ? <p className="tm-error">Enter a colour as HEX, rgb() or hsl().</p> : null}
      {color ? (
        <>
          <div className="h-24 rounded-2xl" style={{ background: rows[1][1] }} />
          <div className="space-y-2">
            {rows.map(([label, value]) => (
              <div key={label} className="tm-file-row">
                <strong className="w-16 text-sm">{label}</strong>
                <code className="tm-mono flex-1">{value}</code>
                <CopyButton value={value} />
              </div>
            ))}
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded-2xl p-4 text-center font-semibold" style={{ background: rows[0][1], color: "#fff" }}>White text · {contrastWhite}:1 {Number(contrastWhite) >= 4.5 ? "✓ AA" : "✗"}</div>
            <div className="rounded-2xl p-4 text-center font-semibold" style={{ background: rows[0][1], color: "#000" }}>Black text · {contrastBlack}:1 {Number(contrastBlack) >= 4.5 ? "✓ AA" : "✗"}</div>
          </div>
        </>
      ) : null}
    </ToolFrame>
  );
}
