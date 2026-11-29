"use client";

import { useState } from "react";
import ServerConvertTool, { withExt } from "@/components/tools/common/ServerConvertTool";
import { Field } from "@/components/tools/common/ToolFrame";

const AUDIO_EXTS = [".mp3", ".wav", ".ogg", ".opus", ".flac", ".m4a", ".aac"];
const VIDEO_EXTS = [".mp4", ".mov", ".m4v", ".webm", ".mkv", ".avi"];
export const AUDIO_FORMATS = [
  ["mp3", "MP3 — plays everywhere"],
  ["m4a", "M4A (AAC) — iPhone friendly"],
  ["wav", "WAV — uncompressed"],
  ["ogg", "OGG Vorbis"],
  ["flac", "FLAC — lossless"],
];

export default function AudioConverter() {
  const [format, setFormat] = useState("mp3");

  return (
    <ServerConvertTool
      title="Audio Converter"
      description="Convert audio between MP3, WAV, M4A, OGG and FLAC, or extract the audio track from a video."
      endpoint="/converter/audio-convert"
      accept={[...AUDIO_EXTS, ...VIDEO_EXTS].join(",") + ",audio/*,video/*"}
      extensions={[...AUDIO_EXTS, ...VIDEO_EXTS]}
      maxSizeMb={100}
      actionLabel={`Convert to ${format.toUpperCase()}`}
      outputName={withExt(format)}
      fields={{ format }}
      settings={
        <Field label="Output format">
          <select className="input" value={format} onChange={(e) => setFormat(e.target.value)}>
            {AUDIO_FORMATS.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
        </Field>
      }
    />
  );
}
