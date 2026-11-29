"use client";

import { useMemo, useState } from "react";
import ToolFrame from "@/components/tools/common/ToolFrame";

export function textStats(text: string) {
  const trimmed = text.trim();
  const words = trimmed ? trimmed.split(/\s+/u).length : 0;
  const sentences = trimmed
    ? (trimmed.match(/[^.!?।]+[.!?।]+|[^.!?।]+$/gu) ?? []).filter((s) => s.trim()).length
    : 0;
  const paragraphs = trimmed ? trimmed.split(/\n\s*\n/).filter((p) => p.trim()).length : 0;
  return {
    words,
    characters: [...text].length,
    charactersNoSpaces: [...text.replace(/\s/g, "")].length,
    sentences,
    paragraphs,
    lines: text ? text.split("\n").length : 0,
    readingMinutes: words / 225,
    speakingMinutes: words / 140,
  };
}

function formatMinutes(minutes: number) {
  if (minutes === 0) return "0 sec";
  if (minutes < 1) return `${Math.max(1, Math.round(minutes * 60))} sec`;
  return `${Math.floor(minutes)} min ${Math.round((minutes % 1) * 60)} sec`;
}

export default function WordCounter() {
  const [text, setText] = useState("");
  const stats = useMemo(() => textStats(text), [text]);
  const topWords = useMemo(() => {
    const counts = new Map<string, number>();
    for (const word of text.toLowerCase().match(/\p{L}[\p{L}'-]*/gu) ?? []) {
      if (word.length < 3) continue;
      counts.set(word, (counts.get(word) ?? 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
  }, [text]);

  const items = [
    ["Words", stats.words],
    ["Characters", stats.characters],
    ["Without spaces", stats.charactersNoSpaces],
    ["Sentences", stats.sentences],
    ["Paragraphs", stats.paragraphs],
    ["Lines", stats.lines],
    ["Reading time", formatMinutes(stats.readingMinutes)],
    ["Speaking time", formatMinutes(stats.speakingMinutes)],
  ] as const;

  return (
    <ToolFrame
      title="Word Counter"
      description="Count words, characters, sentences and paragraphs as you type, with reading and speaking time estimates."
    >
      <div className="tm-stat-grid">
        {items.map(([label, value]) => (
          <div key={label} className="tm-stat">
            <div className="tm-stat__value">{value}</div>
            <div className="tm-stat__label">{label}</div>
          </div>
        ))}
      </div>
      <textarea
        className="input"
        rows={12}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Start typing or paste your text…"
      />
      {topWords.length ? (
        <div>
          <p className="tm-label">Most used words</p>
          <div className="tm-chip-row">
            {topWords.map(([word, count]) => (
              <span key={word} className="tm-chip">
                {word} · {count}
              </span>
            ))}
          </div>
        </div>
      ) : null}
    </ToolFrame>
  );
}
