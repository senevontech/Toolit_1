"use client";

import { useEffect, useRef, useState } from "react";
import { Mic, MicOff } from "lucide-react";
import CopyButton from "@/components/tools/common/CopyButton";
import ToolFrame, { Field } from "@/components/tools/common/ToolFrame";

// The Web Speech API is not in TypeScript's DOM lib yet.
type RecognitionResultEvent = {
  resultIndex: number;
  results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }>;
};
type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: RecognitionResultEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};
type RecognitionCtor = new () => Recognition;

function getRecognitionCtor(): RecognitionCtor | null {
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

const LANGUAGES = [
  ["en-IN", "English (India)"],
  ["en-US", "English (US)"],
  ["en-GB", "English (UK)"],
  ["hi-IN", "Hindi"],
  ["bn-IN", "Bengali"],
  ["ta-IN", "Tamil"],
  ["te-IN", "Telugu"],
  ["mr-IN", "Marathi"],
  ["gu-IN", "Gujarati"],
  ["kn-IN", "Kannada"],
  ["ml-IN", "Malayalam"],
  ["pa-IN", "Punjabi"],
  ["ur-IN", "Urdu"],
];

export default function SpeechToText() {
  const [supported, setSupported] = useState(true);
  const [listening, setListening] = useState(false);
  const [lang, setLang] = useState("en-IN");
  const [finalText, setFinalText] = useState("");
  const [interim, setInterim] = useState("");
  const [error, setError] = useState("");
  const recognitionRef = useRef<Recognition | null>(null);

  useEffect(() => {
    if (!getRecognitionCtor()) setSupported(false);
    return () => recognitionRef.current?.stop();
  }, []);

  const start = () => {
    const Ctor = getRecognitionCtor();
    if (!Ctor) return;
    const recognition = new Ctor();
    recognition.lang = lang;
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.onresult = (event) => {
      let interimText = "";
      let added = "";
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) added += transcript;
        else interimText += transcript;
      }
      if (added) setFinalText((prev) => (prev ? `${prev} ${added.trim()}` : added.trim()));
      setInterim(interimText);
    };
    recognition.onerror = (event) => {
      setError(
        event.error === "not-allowed"
          ? "Microphone access was blocked. Allow it in your browser settings."
          : `Recognition error: ${event.error}`
      );
      setListening(false);
    };
    recognition.onend = () => {
      setListening(false);
      setInterim("");
    };
    setError("");
    recognition.start();
    recognitionRef.current = recognition;
    setListening(true);
  };

  if (!supported) {
    return (
      <ToolFrame title="Speech to Text" local={false}>
        <p className="tm-error">Speech recognition is not available in this browser. Please use Google Chrome or Microsoft Edge.</p>
      </ToolFrame>
    );
  }

  return (
    <ToolFrame
      title="Speech to Text"
      description="Dictate with your microphone and get text instantly. Supports English and major Indian languages."
      local={false}
    >
      <div className="flex flex-wrap items-end gap-4">
        <Field label="Language">
          <select className="input" value={lang} onChange={(e) => setLang(e.target.value)} disabled={listening}>
            {LANGUAGES.map(([code, name]) => (
              <option key={code} value={code}>
                {name}
              </option>
            ))}
          </select>
        </Field>
        {listening ? (
          <button type="button" className="btn inline-flex items-center gap-2" onClick={() => recognitionRef.current?.stop()}>
            <MicOff size={16} /> Stop
          </button>
        ) : (
          <button type="button" className="btn inline-flex items-center gap-2" onClick={start}>
            <Mic size={16} /> Start listening
          </button>
        )}
      </div>
      {error ? <p className="tm-error">{error}</p> : null}
      <textarea
        className="input"
        rows={10}
        value={finalText + (interim ? ` ${interim}` : "")}
        onChange={(e) => setFinalText(e.target.value)}
        placeholder="Your words will appear here…"
      />
      <div className="flex justify-between">
        <button type="button" className="btn-ghost btn-sm" onClick={() => setFinalText("")} disabled={!finalText}>
          Clear
        </button>
        <CopyButton value={finalText} />
      </div>
      <p className="text-xs text-slate-400">
        Speech recognition is provided by your browser. In Chrome, audio is sent to Google&apos;s speech service.
      </p>
    </ToolFrame>
  );
}
