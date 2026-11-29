"use client";

import { useState } from "react";
import ServerConvertTool, { withSuffix } from "@/components/tools/common/ServerConvertTool";
import { Field } from "@/components/tools/common/ToolFrame";
import { AUDIO_FORMATS } from "./AudioConverter";

const AUDIO_EXTS = [".mp3", ".wav", ".ogg", ".opus", ".flac", ".m4a", ".aac"];

function toSeconds(value: string) {
  if (/^\d+(\.\d+)?$/.test(value)) return Number(value);
  const parts = value.split(":").map(Number);
  if (parts.some(Number.isNaN)) return NaN;
  return parts.reduce((total, p) => total * 60 + p, 0);
}

export default function AudioCutter() {
  const [start, setStart] = useState("0:00");
  const [end, setEnd] = useState("0:30");
  const [format, setFormat] = useState("mp3");

  return (
    <ServerConvertTool
      title="Audio Cutter"
      description="Trim MP3, WAV, M4A and other audio files — cut a ringtone, remove silence or keep just the part you need."
      endpoint="/converter/audio-cut"
      accept={AUDIO_EXTS.join(",") + ",audio/*"}
      extensions={AUDIO_EXTS}
      actionLabel="Cut Audio"
      outputName={withSuffix("clip", format)}
      fields={{ startTime: start, endTime: end, format }}
      validate={() => {
        const s = toSeconds(start);
        const e = toSeconds(end);
        if (Number.isNaN(s) || Number.isNaN(e)) return "Use seconds (e.g. 45) or m:ss (e.g. 1:30).";
        if (e <= s) return "End time must be after the start time.";
        return null;
      }}
      settings={
        <div className="grid gap-3 md:grid-cols-3">
          <Field label="Start (m:ss)"><input className="input" value={start} onChange={(e) => setStart(e.target.value)} /></Field>
          <Field label="End (m:ss)"><input className="input" value={end} onChange={(e) => setEnd(e.target.value)} /></Field>
          <Field label="Save as">
            <select className="input" value={format} onChange={(e) => setFormat(e.target.value)}>
              {AUDIO_FORMATS.map(([id]) => <option key={id} value={id}>{id.toUpperCase()}</option>)}
            </select>
          </Field>
        </div>
      }
      note="Tip: for a phone ringtone keep it under 30 seconds and save as M4A (iPhone) or MP3 (Android)."
    />
  );
}
