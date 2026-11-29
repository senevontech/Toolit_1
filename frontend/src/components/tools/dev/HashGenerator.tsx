"use client";

import { useEffect, useState } from "react";
import CopyButton from "@/components/tools/common/CopyButton";
import FileDropZone from "@/components/tools/common/FileDropZone";
import ToolFrame from "@/components/tools/common/ToolFrame";

/* Compact MD5 (Web Crypto does not provide it). Public-domain algorithm (RFC 1321). */
function md5(bytes: Uint8Array): string {
  const K = Array.from({ length: 64 }, (_, i) => Math.floor(Math.abs(Math.sin(i + 1)) * 2 ** 32) >>> 0);
  const S = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21];
  const len = bytes.length;
  const padded = new Uint8Array(((len + 8) >> 6) * 64 + 64);
  padded.set(bytes);
  padded[len] = 0x80;
  const bitLen = len * 8;
  const view = new DataView(padded.buffer);
  view.setUint32(padded.length - 8, bitLen >>> 0, true);
  view.setUint32(padded.length - 4, Math.floor(bitLen / 2 ** 32), true);
  let a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476;
  for (let off = 0; off < padded.length; off += 64) {
    let a = a0, b = b0, c = c0, d = d0;
    for (let i = 0; i < 64; i += 1) {
      let f: number, g: number;
      if (i < 16) { f = (b & c) | (~b & d); g = i; }
      else if (i < 32) { f = (d & b) | (~d & c); g = (5 * i + 1) % 16; }
      else if (i < 48) { f = b ^ c ^ d; g = (3 * i + 5) % 16; }
      else { f = c ^ (b | ~d); g = (7 * i) % 16; }
      const tmp = d;
      d = c;
      c = b;
      const sum = (a + f + K[i] + view.getUint32(off + g * 4, true)) >>> 0;
      const s = S[(i >> 4) * 4 + (i % 4)];
      b = (b + ((sum << s) | (sum >>> (32 - s)))) >>> 0;
      a = tmp;
    }
    a0 = (a0 + a) >>> 0; b0 = (b0 + b) >>> 0; c0 = (c0 + c) >>> 0; d0 = (d0 + d) >>> 0;
  }
  const out = new DataView(new ArrayBuffer(16));
  [a0, b0, c0, d0].forEach((v, i) => out.setUint32(i * 4, v, true));
  return [...new Uint8Array(out.buffer)].map((x) => x.toString(16).padStart(2, "0")).join("");
}

const toHex = (buf: ArrayBuffer) => [...new Uint8Array(buf)].map((x) => x.toString(16).padStart(2, "0")).join("");
const ALGOS = ["MD5", "SHA-1", "SHA-256", "SHA-384", "SHA-512"] as const;

async function hashAll(bytes: Uint8Array) {
  const result: Record<string, string> = { MD5: md5(bytes) };
  for (const algo of ALGOS.slice(1)) {
    result[algo] = toHex(await crypto.subtle.digest(algo, bytes as BufferSource));
  }
  return result;
}

export default function HashGenerator() {
  const [mode, setMode] = useState<"text" | "file">("text");
  const [text, setText] = useState("");
  const [fileName, setFileName] = useState("");
  const [hashes, setHashes] = useState<Record<string, string>>({});
  const [uppercase, setUppercase] = useState(false);

  useEffect(() => {
    if (mode !== "text") return;
    let cancelled = false;
    void hashAll(new TextEncoder().encode(text)).then((h) => !cancelled && setHashes(h));
    return () => {
      cancelled = true;
    };
  }, [text, mode]);

  return (
    <ToolFrame title="Hash Generator" description="Create MD5, SHA-1, SHA-256, SHA-384 and SHA-512 hashes of text or files to verify integrity.">
      <div className="tm-segmented" role="group">
        <button type="button" aria-pressed={mode === "text"} onClick={() => setMode("text")}>Text</button>
        <button type="button" aria-pressed={mode === "file"} onClick={() => { setMode("file"); setHashes({}); setFileName(""); }}>File</button>
      </div>
      {mode === "text" ? (
        <textarea className="input tm-mono" rows={6} value={text} onChange={(e) => setText(e.target.value)} placeholder="Type or paste text…" />
      ) : (
        <>
          <FileDropZone accept="*/*" onFiles={async ([file]) => { setFileName(file.name); setHashes(await hashAll(new Uint8Array(await file.arrayBuffer()))); }} hint="Any file type — it stays on your device" />
          {fileName ? <p className="text-sm">File: <strong>{fileName}</strong></p> : null}
        </>
      )}
      <label className="inline-flex items-center gap-2 text-sm"><input type="checkbox" checked={uppercase} onChange={(e) => setUppercase(e.target.checked)} /> Uppercase hex</label>
      <div className="space-y-3">
        {ALGOS.map((algo) => {
          const value = hashes[algo] ? (uppercase ? hashes[algo].toUpperCase() : hashes[algo]) : "";
          return (
            <div key={algo} className="tm-file-row">
              <strong className="w-20 shrink-0 text-sm">{algo}</strong>
              <code className="tm-mono min-w-0 flex-1 break-all">{value || "—"}</code>
              <CopyButton value={value} />
            </div>
          );
        })}
      </div>
      <p className="text-xs text-slate-400">MD5 and SHA-1 are fine for checksums but are not secure for passwords or signatures.</p>
    </ToolFrame>
  );
}
