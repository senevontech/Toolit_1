"use client";

import { useEffect, useRef, useState } from "react";
import { Circle, Pause, Play, Square } from "lucide-react";
import ToolFrame from "@/components/tools/common/ToolFrame";
import { downloadFile } from "@/lib/downloadUtils";
import { useObjectUrl } from "@/lib/useObjectUrl";

function pickMimeType() {
  const candidates = ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm", "video/mp4"];
  return candidates.find((t) => typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(t)) ?? "";
}

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export default function ScreenRecorder() {
  const [supported, setSupported] = useState(true);
  const [state, setState] = useState<"idle" | "recording" | "paused">("idle");
  const [mic, setMic] = useState(true);
  const [systemAudio, setSystemAudio] = useState(true);
  const [seconds, setSeconds] = useState(0);
  const [result, setResult] = useState<Blob | null>(null);
  const [error, setError] = useState("");
  const recorder = useRef<MediaRecorder | null>(null);
  const streams = useRef<MediaStream[]>([]);
  const timer = useRef<number | null>(null);
  const resultUrl = useObjectUrl(result);

  useEffect(() => {
    if (!navigator.mediaDevices?.getDisplayMedia || typeof MediaRecorder === "undefined") setSupported(false);
    return () => stopAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stopAll = () => {
    streams.current.forEach((s) => s.getTracks().forEach((t) => t.stop()));
    streams.current = [];
    if (timer.current) window.clearInterval(timer.current);
  };

  const start = async () => {
    setError("");
    setResult(null);
    try {
      const display = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 30 }, audio: systemAudio });
      streams.current = [display];
      const tracks = [...display.getVideoTracks()];
      const audioSources: MediaStream[] = [];
      if (display.getAudioTracks().length) audioSources.push(display);
      if (mic) {
        try {
          const micStream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
          streams.current.push(micStream);
          audioSources.push(micStream);
        } catch {
          setError("Microphone was blocked — recording without it.");
        }
      }
      if (audioSources.length === 1) tracks.push(...audioSources[0].getAudioTracks());
      if (audioSources.length > 1) {
        // mix system audio + mic into one track
        const ctx = new AudioContext();
        const dest = ctx.createMediaStreamDestination();
        audioSources.forEach((s) => ctx.createMediaStreamSource(s).connect(dest));
        tracks.push(...dest.stream.getAudioTracks());
      }
      const mimeType = pickMimeType();
      const rec = new MediaRecorder(new MediaStream(tracks), mimeType ? { mimeType, videoBitsPerSecond: 4_000_000 } : undefined);
      const chunks: Blob[] = [];
      rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      rec.onstop = () => {
        setResult(new Blob(chunks, { type: rec.mimeType || "video/webm" }));
        setState("idle");
        stopAll();
      };
      // user pressed the browser's own "Stop sharing" button
      display.getVideoTracks()[0].addEventListener("ended", () => rec.state !== "inactive" && rec.stop());
      rec.start(1000);
      recorder.current = rec;
      setSeconds(0);
      timer.current = window.setInterval(() => setSeconds((s) => (recorder.current?.state === "recording" ? s + 1 : s)), 1000);
      setState("recording");
    } catch (err) {
      stopAll();
      if ((err as DOMException)?.name !== "NotAllowedError") setError("Could not start screen capture.");
    }
  };

  if (!supported) {
    return (
      <ToolFrame title="Screen Recorder">
        <p className="tm-error">Screen recording is not supported in this browser. Use Chrome, Edge or Firefox on a desktop computer.</p>
      </ToolFrame>
    );
  }

  const ext = result?.type.includes("mp4") ? "mp4" : "webm";

  return (
    <ToolFrame title="Screen Recorder" description="Record your screen, a window or a browser tab with microphone and system audio — free, no install, no watermark, no time limit.">
      {state === "idle" ? (
        <>
          <div className="flex flex-wrap gap-5 text-sm">
            <label className="inline-flex items-center gap-2"><input type="checkbox" checked={mic} onChange={(e) => setMic(e.target.checked)} /> Record microphone</label>
            <label className="inline-flex items-center gap-2"><input type="checkbox" checked={systemAudio} onChange={(e) => setSystemAudio(e.target.checked)} /> Record system / tab audio</label>
          </div>
          <button type="button" className="btn inline-flex items-center gap-2" onClick={start}><Circle size={14} fill="currentColor" /> Start recording</button>
        </>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-2 font-bold" style={{ color: "#ef4444" }}>
            <Circle size={12} fill="currentColor" className={state === "recording" ? "animate-pulse" : ""} /> {fmt(seconds)}
          </span>
          {state === "recording" ? (
            <button type="button" className="btn-outline inline-flex items-center gap-2" onClick={() => { recorder.current?.pause(); setState("paused"); }}><Pause size={14} /> Pause</button>
          ) : (
            <button type="button" className="btn-outline inline-flex items-center gap-2" onClick={() => { recorder.current?.resume(); setState("recording"); }}><Play size={14} /> Resume</button>
          )}
          <button type="button" className="btn inline-flex items-center gap-2" onClick={() => recorder.current?.stop()}><Square size={14} /> Stop</button>
        </div>
      )}
      {error ? <p className="tm-error">{error}</p> : null}
      {result && resultUrl ? (
        <section className="neu-card space-y-3 p-5">
          <video src={resultUrl} controls className="w-full rounded-lg" />
          <button type="button" className="btn" onClick={() => downloadFile(result, `screen-recording-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-")}.${ext}`)}>
              Download recording ({(result.size / 1024 / 1024).toFixed(1)} MB)
            </button>
          {ext === "webm" ? <p className="text-xs text-slate-400">Saved as WebM. Need MP4? Use the Video Compressor to convert it.</p> : null}
        </section>
      ) : null}
    </ToolFrame>
  );
}
