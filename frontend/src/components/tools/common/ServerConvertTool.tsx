"use client";

import { useState, type ReactNode } from "react";
import { FileText, Loader2, X } from "lucide-react";

import { convertToBlob } from "@/lib/api";
import { downloadFile } from "@/lib/downloadUtils";
import FileDropZone, { formatBytes } from "./FileDropZone";
import PrivacyBadge from "./PrivacyBadge";

type ServerConvertToolProps = {
  title: string;
  description: string;
  endpoint: string;
  accept: string;
  /** e.g. ".pdf" or [".doc", ".docx"] — checked before upload */
  extensions: string[];
  actionLabel: string;
  /** builds the download name from the input file name */
  outputName: (inputName: string) => string;
  maxSizeMb?: number;
  fields?: Record<string, string>;
  settings?: ReactNode;
  /** return an error message to block submission */
  validate?: () => string | null;
  note?: string;
};

function baseName(name: string) {
  const dot = name.lastIndexOf(".");
  return dot > 0 ? name.slice(0, dot) : name;
}

export const withExt = (ext: string) => (name: string) => `${baseName(name)}.${ext}`;
export const withSuffix = (suffix: string, ext: string) => (name: string) =>
  `${baseName(name)}-${suffix}.${ext}`;

export default function ServerConvertTool({
  title,
  description,
  endpoint,
  accept,
  extensions,
  actionLabel,
  outputName,
  maxSizeMb = 50,
  fields,
  settings,
  validate,
  note,
}: ServerConvertToolProps) {
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<"idle" | "uploading" | "processing" | "done">("idle");
  const [uploadPercent, setUploadPercent] = useState(0);
  const [error, setError] = useState("");

  const busy = status === "uploading" || status === "processing";

  const pickFile = (files: File[]) => {
    const next = files[0];
    setError("");
    setStatus("idle");
    const ext = next.name.slice(next.name.lastIndexOf(".")).toLowerCase();
    if (!extensions.includes(ext)) {
      setError(`Please choose a ${extensions.join(" or ")} file.`);
      return;
    }
    if (next.size > maxSizeMb * 1024 * 1024) {
      setError(`This file is ${formatBytes(next.size)}. The maximum is ${maxSizeMb} MB.`);
      return;
    }
    setFile(next);
  };

  const run = async () => {
    if (!file || busy) return;
    const validationError = validate?.();
    if (validationError) {
      setError(validationError);
      return;
    }
    setError("");
    setStatus("uploading");
    setUploadPercent(0);
    try {
      const blob = await convertToBlob(endpoint, file, fields, {
        onProgress: (percent) => {
          if (percent === null) setStatus("processing");
          else setUploadPercent(percent);
        },
      });
      downloadFile(blob, outputName(file.name));
      setStatus("done");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Conversion failed.");
      setStatus("idle");
    }
  };

  return (
    <div className="tool-container">
      <div className="space-y-6">
        <div>
          <h2 className="tool-title">{title}</h2>
          <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-400">{description}</p>
        </div>

        <section className="neu-card space-y-5 p-5 md:p-6">
          {file ? (
            <div className="tm-file-row">
              <FileText size={20} aria-hidden />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{file.name}</p>
                <p className="text-xs text-slate-400">{formatBytes(file.size)}</p>
              </div>
              <button
                type="button"
                className="btn-ghost btn-sm"
                onClick={() => {
                  setFile(null);
                  setStatus("idle");
                }}
                disabled={busy}
                aria-label="Remove file"
              >
                <X size={14} />
              </button>
            </div>
          ) : (
            <FileDropZone accept={accept} onFiles={pickFile} hint={`Max ${maxSizeMb} MB`} />
          )}

          {settings ? <div className="space-y-3">{settings}</div> : null}

          <button type="button" className="btn w-full" onClick={run} disabled={!file || busy}>
            {busy ? (
              <span className="inline-flex items-center gap-2">
                <Loader2 size={16} className="animate-spin" />
                {status === "uploading" ? `Uploading ${uploadPercent}%` : "Converting…"}
              </span>
            ) : (
              actionLabel
            )}
          </button>

          {status === "uploading" ? (
            <div className="tm-progress" aria-hidden>
              <div className="tm-progress__bar" style={{ width: `${uploadPercent}%` }} />
            </div>
          ) : null}

          {status === "done" ? (
            <p className="tm-success">Done — your download should start automatically.</p>
          ) : null}
          {error ? <p className="tm-error" role="alert">{error}</p> : null}
          {note ? <p className="text-xs leading-6 text-slate-400">{note}</p> : null}
          <PrivacyBadge mode="server" />
        </section>
      </div>
    </div>
  );
}
