"use client";

import { useEffect, useState } from "react";
import CalculatorShell from "./CalculatorShell";

const DAY = 86400000;
const today = () => new Date().toISOString().slice(0, 10);

/** Calendar difference in years / months / days between two dates (start <= end). */
function ymd(start: Date, end: Date) {
  let years = end.getFullYear() - start.getFullYear();
  let months = end.getMonth() - start.getMonth();
  let days = end.getDate() - start.getDate();
  if (days < 0) {
    months -= 1;
    days += new Date(end.getFullYear(), end.getMonth(), 0).getDate();
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }
  return { years, months, days };
}

function workingDays(start: Date, end: Date, includeSaturday: boolean) {
  let count = 0;
  const d = new Date(start);
  while (d <= end) {
    const day = d.getDay();
    if (day !== 0 && (includeSaturday || day !== 6)) count += 1;
    d.setDate(d.getDate() + 1);
  }
  return count;
}

export default function DateDifferenceCalculator() {
  const [mode, setMode] = useState<"between" | "add">("between");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  // default to today after mount (avoids a build-time date in the static HTML)
  useEffect(() => {
    setFrom(today());
    setTo(today());
  }, []);
  const [includeEnd, setIncludeEnd] = useState(false);
  const [saturdays, setSaturdays] = useState(false);
  const [amount, setAmount] = useState("30");
  const [unit, setUnit] = useState<"days" | "weeks" | "months" | "years">("days");
  const [results, setResults] = useState<{ label: string; value: string }[]>([]);

  const calculate = () => {
    const a = new Date(`${from}T00:00:00`);
    if (Number.isNaN(a.getTime())) return setResults([]);
    if (mode === "add") {
      const n = Number(amount);
      if (!Number.isFinite(n)) return setResults([]);
      const r = new Date(a);
      if (unit === "days") r.setDate(r.getDate() + n);
      if (unit === "weeks") r.setDate(r.getDate() + n * 7);
      if (unit === "months") r.setMonth(r.getMonth() + n);
      if (unit === "years") r.setFullYear(r.getFullYear() + n);
      return setResults([{ label: "Resulting date", value: r.toLocaleDateString(undefined, { weekday: "long", year: "numeric", month: "long", day: "numeric" }) }]);
    }
    const b = new Date(`${to}T00:00:00`);
    if (Number.isNaN(b.getTime())) return setResults([]);
    const [start, end] = a <= b ? [a, b] : [b, a];
    const totalDays = Math.round((end.getTime() - start.getTime()) / DAY) + (includeEnd ? 1 : 0);
    const endForYmd = includeEnd ? new Date(end.getTime() + DAY) : end;
    const { years, months, days } = ymd(start, endForYmd);
    const endForWork = includeEnd ? end : new Date(end.getTime() - DAY);
    setResults([
      { label: "Duration", value: `${years} years, ${months} months, ${days} days` },
      { label: "Total days", value: totalDays.toLocaleString() },
      { label: "Total weeks", value: `${Math.floor(totalDays / 7)} weeks ${totalDays % 7} days` },
      { label: "Total months", value: (years * 12 + months).toLocaleString() },
      { label: `Working days (Mon–${saturdays ? "Sat" : "Fri"})`, value: workingDays(start, endForWork, saturdays).toLocaleString() },
      { label: "Total hours", value: (totalDays * 24).toLocaleString() },
    ]);
  };

  return (
    <CalculatorShell
      title="Date Difference Calculator"
      description="Count the days, weeks, months and working days between two dates, or add and subtract days from a date."
      actionLabel="Calculate"
      onCalculate={calculate}
      results={results}
      note="Working days exclude weekends only — public holidays are not removed."
    >
      <div className="tm-segmented" role="group">
        <button type="button" aria-pressed={mode === "between"} onClick={() => setMode("between")}>Between two dates</button>
        <button type="button" aria-pressed={mode === "add"} onClick={() => setMode("add")}>Add / subtract</button>
      </div>
      <label className="block"><span className="tm-label">{mode === "add" ? "Start date" : "From"}</span><input className="input" type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
      {mode === "between" ? (
        <>
          <label className="block"><span className="tm-label">To</span><input className="input" type="date" value={to} onChange={(e) => setTo(e.target.value)} /></label>
          <label className="inline-flex items-center gap-2 text-sm"><input type="checkbox" checked={includeEnd} onChange={(e) => setIncludeEnd(e.target.checked)} /> Include the end date</label>
          <label className="inline-flex items-center gap-2 text-sm"><input type="checkbox" checked={saturdays} onChange={(e) => setSaturdays(e.target.checked)} /> Saturdays are working days</label>
        </>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          <label className="block"><span className="tm-label">Amount (negative to subtract)</span><input className="input" type="number" value={amount} onChange={(e) => setAmount(e.target.value)} /></label>
          <label className="block">
            <span className="tm-label">Unit</span>
            <select className="input" value={unit} onChange={(e) => setUnit(e.target.value as typeof unit)}>
              <option value="days">Days</option>
              <option value="weeks">Weeks</option>
              <option value="months">Months</option>
              <option value="years">Years</option>
            </select>
          </label>
        </div>
      )}
    </CalculatorShell>
  );
}
