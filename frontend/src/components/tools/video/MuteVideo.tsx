"use client";

import ServerConvertTool from "@/components/tools/common/ServerConvertTool";

const VIDEO_EXTS = [".mp4", ".mov", ".m4v", ".webm", ".mkv", ".avi"];

export default function MuteVideo() {
  return (
    <ServerConvertTool
      title="Mute Video"
      description="Remove the audio track from a video without re-encoding — quality stays exactly the same."
      endpoint="/converter/video-mute"
      accept={VIDEO_EXTS.join(",") + ",video/*"}
      extensions={VIDEO_EXTS}
      maxSizeMb={100}
      actionLabel="Remove Audio"
      outputName={(name) => {
        const dot = name.lastIndexOf(".");
        const ext = name.slice(dot + 1).toLowerCase();
        const outExt = ["mkv", "webm", "avi", "mov"].includes(ext) ? ext : "mp4";
        return `${dot > 0 ? name.slice(0, dot) : name}-muted.${outExt}`;
      }}
    />
  );
}
