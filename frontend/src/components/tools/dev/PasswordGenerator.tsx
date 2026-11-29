"use client";

import { useCallback, useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import CopyButton from "@/components/tools/common/CopyButton";
import ToolFrame, { Field } from "@/components/tools/common/ToolFrame";

const SETS = {
  lower: "abcdefghijklmnopqrstuvwxyz",
  upper: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  digits: "0123456789",
  symbols: "!@#$%^&*()-_=+[]{};:,.?/~",
};
const AMBIGUOUS = /[O0oIl1|]/g;

function secureIndex(max: number) {
  // rejection sampling to avoid modulo bias
  const limit = Math.floor(0xffffffff / max) * max;
  const buf = new Uint32Array(1);
  do crypto.getRandomValues(buf);
  while (buf[0] >= limit);
  return buf[0] % max;
}

export function strength(password: string, poolSize: number) {
  const bits = password.length * Math.log2(Math.max(poolSize, 1));
  if (bits < 40) return { label: "Weak", color: "#ef4444", bits };
  if (bits < 60) return { label: "Fair", color: "#f59e0b", bits };
  if (bits < 80) return { label: "Strong", color: "#22c55e", bits };
  return { label: "Very strong", color: "#16a34a", bits };
}

export default function PasswordGenerator() {
  const [length, setLength] = useState(16);
  const [opts, setOpts] = useState({ lower: true, upper: true, digits: true, symbols: true });
  const [avoidAmbiguous, setAvoidAmbiguous] = useState(true);
  const [count, setCount] = useState(1);
  const [passwords, setPasswords] = useState<string[]>([]);

  const enabled = (Object.keys(SETS) as Array<keyof typeof SETS>).filter((k) => opts[k]);
  const pool = enabled.map((k) => (avoidAmbiguous ? SETS[k].replace(AMBIGUOUS, "") : SETS[k])).join("");

  const generate = useCallback(() => {
    if (!pool) {
      setPasswords([]);
      return;
    }
    const make = () => {
      // guarantee one char from every selected set, then shuffle
      const chars = enabled.map((k) => {
        const set = avoidAmbiguous ? SETS[k].replace(AMBIGUOUS, "") : SETS[k];
        return set[secureIndex(set.length)];
      });
      while (chars.length < length) chars.push(pool[secureIndex(pool.length)]);
      for (let i = chars.length - 1; i > 0; i -= 1) {
        const j = secureIndex(i + 1);
        [chars[i], chars[j]] = [chars[j], chars[i]];
      }
      return chars.slice(0, length).join("");
    };
    setPasswords(Array.from({ length: Math.min(50, Math.max(1, count)) }, make));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pool, length, count]);

  useEffect(generate, [generate]);
  const s = passwords[0] ? strength(passwords[0], pool.length) : null;

  return (
    <ToolFrame title="Password Generator" description="Create strong, random passwords with your browser's cryptographically secure generator. Nothing is sent or stored.">
      <div className="neu-card space-y-3 p-5">
        <div className="flex items-center gap-3">
          <code className="tm-mono min-w-0 flex-1 break-all text-lg">{passwords[0] ?? "Select at least one character set"}</code>
          <button type="button" className="btn-ghost btn-sm" onClick={generate} aria-label="Regenerate"><RefreshCw size={14} /></button>
          <CopyButton value={passwords[0] ?? ""} />
        </div>
        {s ? (
          <div>
            <div className="tm-progress"><div className="tm-progress__bar" style={{ width: `${Math.min(100, (s.bits / 100) * 100)}%`, background: s.color }} /></div>
            <p className="mt-1 text-xs" style={{ color: s.color }}>{s.label} · ~{Math.round(s.bits)} bits of entropy</p>
          </div>
        ) : null}
      </div>
      <Field label={`Length: ${length}`}>
        <input type="range" min={6} max={64} value={length} onChange={(e) => setLength(Number(e.target.value))} className="w-full" />
      </Field>
      <div className="flex flex-wrap gap-4 text-sm">
        {([["lower", "a–z"], ["upper", "A–Z"], ["digits", "0–9"], ["symbols", "!@#$"]] as const).map(([key, label]) => (
          <label key={key} className="inline-flex items-center gap-2">
            <input type="checkbox" checked={opts[key]} onChange={(e) => setOpts((o) => ({ ...o, [key]: e.target.checked }))} /> {label}
          </label>
        ))}
        <label className="inline-flex items-center gap-2"><input type="checkbox" checked={avoidAmbiguous} onChange={(e) => setAvoidAmbiguous(e.target.checked)} /> Avoid look-alikes (0/O, 1/l)</label>
      </div>
      <Field label="Generate several">
        <input className="input !w-32" type="number" min={1} max={50} value={count} onChange={(e) => setCount(Number(e.target.value) || 1)} />
      </Field>
      {passwords.length > 1 ? (
        <>
          <textarea className="input tm-mono" rows={Math.min(12, passwords.length)} value={passwords.join("\n")} readOnly />
          <CopyButton value={passwords.join("\n")} label="Copy all" />
        </>
      ) : null}
    </ToolFrame>
  );
}
