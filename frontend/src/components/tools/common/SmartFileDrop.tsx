"use client";

import { useState, type DragEvent } from "react";
import Link from "next/link";
import { FileUp, X } from "lucide-react";
import { tools } from "@/lib/tools";

/** Suggested tools per detected file kind, most useful first. */
const SUGGESTIONS: Record<string, string[]> = {
  pdf: ["pdf-compressor", "merge-pdf", "pdf-to-word", "sign-pdf", "split-pdf", "pdf-to-images", "image-to-text", "protect-pdf"],
  image: ["image-compressor", "resize-image-to-kb", "background-remover", "crop-image", "jpg-to-pdf", "image-to-text", "webp-converter", "image-resizer"],
  heic: ["heic-to-jpg", "jpg-to-pdf", "image-compressor"],
  word: ["word-to-pdf", "word-to-html"],
  excel: ["excel-to-pdf"],
  powerpoint: ["powerpoint-to-pdf"],
  video: ["video-compressor", "video-to-mp3", "video-cutter", "video-to-gif", "mute-video", "audio-converter"],
  audio: ["audio-cutter", "audio-converter"],
  text: ["txt-to-pdf", "word-counter", "remove-duplicate-lines", "case-converter"],
  csv: ["csv-json-converter"],
  json: ["json-formatter", "csv-json-converter", "yaml-json-converter"],
  yaml: ["yaml-json-converter"],
  markdown: ["markdown-preview"],
  xml: ["xml-formatter"],
  other: ["hash-generator"],
};

export function detectKind(file: File): string {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (ext === "pdf" || file.type === "application/pdf") return "pdf";
  if (ext === "heic" || ext === "heif") return "heic";
  if (file.type.startsWith("image/")) return "image";
  if (["doc", "docx", "odt", "rtf"].includes(ext)) return "word";
  if (["xls", "xlsx", "ods"].includes(ext)) return "excel";
  if (["ppt", "pptx", "odp"].includes(ext)) return "powerpoint";
  if (file.type.startsWith("video/") || ["mp4", "mov", "mkv", "avi", "webm", "m4v"].includes(ext)) return "video";
  if (file.type.startsWith("audio/") || ["mp3", "wav", "m4a", "ogg", "flac", "aac", "opus"].includes(ext)) return "audio";
  if (ext === "csv") return "csv";
  if (ext === "json") return "json";
  if (ext === "yaml" || ext === "yml") return "yaml";
  if (ext === "md" || ext === "markdown") return "markdown";
  if (ext === "xml") return "xml";
  if (ext === "txt" || file.type.startsWith("text/")) return "text";
  return "other";
}

const LABELS: Record<string, string> = {
  pdf: "PDF", image: "image", heic: "iPhone HEIC photo", word: "Word document", excel: "Excel spreadsheet",
  powerpoint: "PowerPoint file", video: "video", audio: "audio file", text: "text file", csv: "CSV file",
  json: "JSON file", yaml: "YAML file", markdown: "Markdown file", xml: "XML file", other: "file",
};

export default function SmartFileDrop() {
  const [kind, setKind] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [dragging, setDragging] = useState(false);

  const handle = (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    setKind(detectKind(file));
    setName(file.name);
  };

  const suggestions = kind ? SUGGESTIONS[kind].map((slug) => tools.find((t) => t.slug === slug)).filter(Boolean) : [];

  return (
    <div className="tm-smartdrop">
      {!kind ? (
        <label
          className={`tm-dropzone${dragging ? " is-dragging" : ""}`}
          style={{ padding: "1.1rem 1rem" }}
          onDragOver={(e: DragEvent) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e: DragEvent) => { e.preventDefault(); setDragging(false); handle(e.dataTransfer.files); }}
        >
          <FileUp size={22} aria-hidden />
          <span className="tm-dropzone__label">Not sure which tool? Drop a file here</span>
          <span className="tm-dropzone__hint">We&apos;ll suggest what you can do with it — nothing is uploaded</span>
          <input type="file" hidden onChange={(e) => handle(e.target.files)} />
        </label>
      ) : (
        <div className="neu-card space-y-3 p-4 text-left">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm">
              <strong className="break-all">{name}</strong> looks like {/^[aeiou]/i.test(LABELS[kind]) ? "an" : "a"} {LABELS[kind]}. Try:
            </p>
            <button type="button" className="btn-ghost btn-sm" onClick={() => setKind(null)} aria-label="Clear"><X size={14} /></button>
          </div>
          <div className="tm-chip-row">
            {suggestions.map((t) => (
              <Link key={t!.slug} href={`/tools/${t!.slug}/`} className="tm-chip">
                <span aria-hidden>{t!.icon}</span> {t!.name}
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
