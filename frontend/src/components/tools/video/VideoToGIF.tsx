"use client";

import { useState } from "react";
import ServerConvertTool, { withExt } from "@/components/tools/common/ServerConvertTool";
import { Field } from "@/components/tools/common/ToolFrame";

const VIDEO_EXTS = [".mp4", ".mov", ".m4v", ".webm", ".mkv", ".avi"];

export default function VideoToGIF() {
  const [start, setStart] = useState("0");
  const [duration, setDuration] = useState("5");
  const [width, setWidth] = useState("480");
  const [fps, setFps] = useState("12");

  return (
    <ServerConvertTool
      title="Video to GIF"
      description="Turn a short clip from any video into a high-quality animated GIF for chats, docs and social media."
      endpoint="/converter/video-gif"
      accept={VIDEO_EXTS.join(",") + ",video/*"}
      extensions={VIDEO_EXTS}
      maxSizeMb={100}
      actionLabel="Create GIF"
      outputName={withExt("gif")}
      fields={{ startTime: start, duration, width, fps }}
      validate={() => (Number(duration) > 0 && Number(duration) <= 30 ? null : "Duration must be between 0.5 and 30 seconds.")}
      settings={
        <div className="grid gap-3 md:grid-cols-4">
          <Field label="Start at (sec or mm:ss)"><input className="input" value={start} onChange={(e) => setStart(e.target.value)} /></Field>
          <Field label="Duration (sec, max 30)"><input className="input" type="number" min={0.5} max={30} step={0.5} value={duration} onChange={(e) => setDuration(e.target.value)} /></Field>
          <Field label="Width">
            <select className="input" value={width} onChange={(e) => setWidth(e.target.value)}>
              {["240", "320", "480", "640", "800"].map((w) => <option key={w} value={w}>{w}px</option>)}
            </select>
          </Field>
          <Field label="Frame rate">
            <select className="input" value={fps} onChange={(e) => setFps(e.target.value)}>
              {["8", "10", "12", "15", "20", "24"].map((f) => <option key={f} value={f}>{f} fps</option>)}
            </select>
          </Field>
        </div>
      }
      note="Smaller width, lower frame rate and shorter clips make much smaller GIFs."
    />
  );
}
