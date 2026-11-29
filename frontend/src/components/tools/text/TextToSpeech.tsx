"use client";

import { useEffect, useState } from "react";
import { Pause, Play, Square } from "lucide-react";
import ToolFrame, { Field } from "@/components/tools/common/ToolFrame";

export default function TextToSpeech() {
  const [text, setText] = useState("");
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [voiceName, setVoiceName] = useState("");
  const [rate, setRate] = useState(1);
  const [pitch, setPitch] = useState(1);
  const [state, setState] = useState<"idle" | "speaking" | "paused">("idle");
  const [supported, setSupported] = useState(true);

  useEffect(() => {
    if (!("speechSynthesis" in window)) {
      setSupported(false);
      return;
    }
    const load = () => {
      const list = window.speechSynthesis.getVoices();
      setVoices(list);
      setVoiceName(
        (current) =>
          current ||
          list.find((v) => v.lang.startsWith("en-IN"))?.name ||
          list.find((v) => v.default)?.name ||
          list[0]?.name ||
          ""
      );
    };
    load();
    window.speechSynthesis.addEventListener("voiceschanged", load);
    return () => {
      window.speechSynthesis.removeEventListener("voiceschanged", load);
      window.speechSynthesis.cancel();
    };
  }, []);

  const speak = () => {
    if (!text.trim()) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const voice = voices.find((v) => v.name === voiceName);
    if (voice) {
      utterance.voice = voice;
      utterance.lang = voice.lang;
    }
    utterance.rate = rate;
    utterance.pitch = pitch;
    utterance.onend = () => setState("idle");
    utterance.onerror = () => setState("idle");
    window.speechSynthesis.speak(utterance);
    setState("speaking");
  };

  if (!supported) {
    return (
      <ToolFrame title="Text to Speech">
        <p className="tm-error">Your browser does not support speech synthesis. Try Chrome, Edge or Safari.</p>
      </ToolFrame>
    );
  }

  return (
    <ToolFrame
      title="Text to Speech"
      description="Listen to any text read aloud using your device's built-in voices, including Indian English and Hindi voices where available."
    >
      <textarea
        className="input"
        rows={8}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Type or paste the text to read aloud…"
      />
      <div className="grid gap-4 md:grid-cols-3">
        <Field label="Voice">
          <select className="input" value={voiceName} onChange={(e) => setVoiceName(e.target.value)}>
            {voices.map((v) => (
              <option key={v.name} value={v.name}>
                {v.name} ({v.lang})
              </option>
            ))}
          </select>
        </Field>
        <Field label={`Speed: ${rate.toFixed(1)}×`}>
          <input type="range" min={0.5} max={2} step={0.1} value={rate} onChange={(e) => setRate(Number(e.target.value))} className="w-full" />
        </Field>
        <Field label={`Pitch: ${pitch.toFixed(1)}`}>
          <input type="range" min={0.5} max={2} step={0.1} value={pitch} onChange={(e) => setPitch(Number(e.target.value))} className="w-full" />
        </Field>
      </div>
      <div className="flex flex-wrap gap-3">
        {state === "idle" ? (
          <button type="button" className="btn inline-flex items-center gap-2" onClick={speak} disabled={!text.trim()}>
            <Play size={16} /> Speak
          </button>
        ) : state === "speaking" ? (
          <button
            type="button"
            className="btn inline-flex items-center gap-2"
            onClick={() => {
              window.speechSynthesis.pause();
              setState("paused");
            }}
          >
            <Pause size={16} /> Pause
          </button>
        ) : (
          <button
            type="button"
            className="btn inline-flex items-center gap-2"
            onClick={() => {
              window.speechSynthesis.resume();
              setState("speaking");
            }}
          >
            <Play size={16} /> Resume
          </button>
        )}
        <button
          type="button"
          className="btn-outline inline-flex items-center gap-2"
          disabled={state === "idle"}
          onClick={() => {
            window.speechSynthesis.cancel();
            setState("idle");
          }}
        >
          <Square size={14} /> Stop
        </button>
      </div>
      <p className="text-xs text-slate-400">
        Available voices depend on your device and browser. Browsers do not allow saving speech-synthesis audio as a file.
      </p>
    </ToolFrame>
  );
}
