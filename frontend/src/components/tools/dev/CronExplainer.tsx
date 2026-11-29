"use client";

import { useEffect, useMemo, useState } from "react";
import CopyButton from "@/components/tools/common/CopyButton";
import ToolFrame from "@/components/tools/common/ToolFrame";

const FIELDS = [
  { name: "minute", min: 0, max: 59 },
  { name: "hour", min: 0, max: 23 },
  { name: "day of month", min: 1, max: 31 },
  { name: "month", min: 1, max: 12, names: ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"] },
  { name: "day of week", min: 0, max: 6, names: ["sun", "mon", "tue", "wed", "thu", "fri", "sat"] },
];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MACROS: Record<string, string> = {
  "@yearly": "0 0 1 1 *",
  "@annually": "0 0 1 1 *",
  "@monthly": "0 0 1 * *",
  "@weekly": "0 0 * * 0",
  "@daily": "0 0 * * *",
  "@midnight": "0 0 * * *",
  "@hourly": "0 * * * *",
};

const PRESETS = [
  ["Every minute", "* * * * *"],
  ["Every 5 minutes", "*/5 * * * *"],
  ["Every hour", "0 * * * *"],
  ["Every day at midnight", "0 0 * * *"],
  ["Every day at 9:30", "30 9 * * *"],
  ["Weekdays at 9:00", "0 9 * * 1-5"],
  ["Every Sunday", "0 0 * * 0"],
  ["1st of every month", "0 0 1 * *"],
];

/** Expands one cron field into the sorted set of allowed values. */
function expand(field: string, idx: number): number[] {
  const { min, max, names } = FIELDS[idx] as { min: number; max: number; names?: string[] };
  const values = new Set<number>();
  for (const part of field.toLowerCase().split(",")) {
    const [rangePart, stepPart] = part.split("/");
    const step = stepPart ? Number(stepPart) : 1;
    if (!Number.isInteger(step) || step < 1) throw new Error(`Invalid step "${part}" in ${FIELDS[idx].name}`);
    const toNum = (v: string) => {
      const n = names ? names.indexOf(v) : -1;
      const num = n >= 0 ? n + min : Number(v);
      if (!Number.isInteger(num)) throw new Error(`Invalid value "${v}" in ${FIELDS[idx].name}`);
      return num;
    };
    const upper = idx === 4 ? 7 : max; // day-of-week accepts 7 as Sunday
    let lo: number, hi: number;
    if (rangePart === "*") [lo, hi] = [min, max];
    else if (rangePart.includes("-")) [lo, hi] = rangePart.split("-").map(toNum) as [number, number];
    else {
      lo = toNum(rangePart);
      hi = stepPart ? max : lo;
    }
    if (lo < min || hi > upper || lo > hi) throw new Error(`"${part}" is out of range for ${FIELDS[idx].name} (${min}-${max})`);
    for (let v = lo; v <= hi; v += step) values.add(idx === 4 && v === 7 ? 0 : v);
  }
  return [...values].sort((a, b) => a - b);
}

function describeList(values: number[], all: number, label: (v: number) => string) {
  if (values.length === all) return null;
  if (values.length > 1) {
    const step = values[1] - values[0];
    if (values.every((v, i) => i === 0 || v - values[i - 1] === step) && step > 1 && values.length > 2) {
      return `every ${step} ${values[0] ? `starting at ${label(values[0])}` : ""}`.trim();
    }
  }
  return values.map(label).join(", ");
}

function describe(fields: number[][]) {
  const [mins, hours, dom, months, dow] = fields;
  const pad = (n: number) => String(n).padStart(2, "0");
  let time: string;
  if (mins.length === 60 && hours.length === 24) time = "Every minute";
  else if (hours.length === 24) time = mins.length === 1 ? `At minute ${mins[0]} of every hour` : `At minutes ${describeList(mins, 60, String)} of every hour`;
  else if (mins.length === 1 && hours.length <= 6) time = `At ${hours.map((h) => `${pad(h)}:${pad(mins[0])}`).join(", ")}`;
  else time = `At minute ${describeList(mins, 60, String) ?? "every"} past hour ${describeList(hours, 24, String)}`;

  const parts = [time];
  const domText = describeList(dom, 31, (d) => `day ${d}`);
  const dowText = describeList(dow, 7, (d) => DAYS[d]);
  if (domText && dowText) parts.push(`on ${domText} or on ${dowText}`);
  else if (domText) parts.push(`on ${domText} of the month`);
  else if (dowText) parts.push(`on ${dowText}`);
  const monthText = describeList(months, 12, (m) => MONTHS[m - 1]);
  if (monthText) parts.push(`in ${monthText}`);
  return parts.join(" ");
}

function nextRuns(fields: number[][], count: number) {
  const [mins, hours, dom, months, dow] = fields.map((f) => new Set(f));
  const domRestricted = fields[2].length !== 31;
  const dowRestricted = fields[4].length !== 7;
  const runs: Date[] = [];
  const d = new Date();
  d.setSeconds(0, 0);
  d.setMinutes(d.getMinutes() + 1);
  for (let guard = 0; guard < 600000 && runs.length < count; guard += 1) {
    const dayOk =
      domRestricted && dowRestricted ? dom.has(d.getDate()) || dow.has(d.getDay()) : dom.has(d.getDate()) && dow.has(d.getDay());
    if (!months.has(d.getMonth() + 1) || !dayOk) {
      d.setDate(d.getDate() + 1);
      d.setHours(0, 0, 0, 0);
      continue;
    }
    if (!hours.has(d.getHours())) {
      d.setHours(d.getHours() + 1, 0, 0, 0);
      continue;
    }
    if (mins.has(d.getMinutes())) runs.push(new Date(d));
    d.setMinutes(d.getMinutes() + 1);
  }
  return runs;
}

export default function CronExplainer() {
  const [expr, setExpr] = useState("*/15 9-17 * * 1-5");
  // next-run times depend on "now", so only compute them in the browser (avoids SSR hydration mismatch)
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const result = useMemo(() => {
    const normalized = MACROS[expr.trim().toLowerCase()] ?? expr.trim();
    const parts = normalized.split(/\s+/);
    if (parts.length !== 5) return { error: "A cron expression needs 5 fields: minute hour day-of-month month day-of-week." };
    try {
      const fields = parts.map(expand);
      return { text: describe(fields), runs: mounted ? nextRuns(fields, 6) : [] };
    } catch (error) {
      return { error: (error as Error).message };
    }
  }, [expr, mounted]);

  return (
    <ToolFrame title="Cron Expression Builder" description="Translate cron schedules into plain English and preview the next run times. Supports ranges, steps, lists and @daily-style macros.">
      <div className="flex items-center gap-3">
        <input className="input tm-mono text-lg" value={expr} onChange={(e) => setExpr(e.target.value)} aria-label="Cron expression" />
        <CopyButton value={expr} />
      </div>
      <div className="grid grid-cols-5 gap-2 text-center text-xs text-slate-400">
        {FIELDS.map((f) => <span key={f.name}>{f.name}</span>)}
      </div>
      {"error" in result && result.error ? (
        <p className="tm-error">{result.error}</p>
      ) : (
        <section className="neu-card space-y-3 p-5">
          <p className="text-lg font-bold">“{result.text}”</p>
          <div>
            <p className="tm-label">Next runs (your local time)</p>
            <ul className="tm-mono space-y-1">
              {result.runs?.map((r) => (
                <li key={r.toISOString()}>
                  {r.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short", year: "numeric" })}{" "}
                  {r.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
      <div>
        <p className="tm-label">Common schedules</p>
        <div className="tm-chip-row">
          {PRESETS.map(([label, value]) => (
            <button key={value} type="button" className="tm-chip" onClick={() => setExpr(value)}>{label}</button>
          ))}
        </div>
      </div>
    </ToolFrame>
  );
}
