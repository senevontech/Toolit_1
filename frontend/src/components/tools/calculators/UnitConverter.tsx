"use client";

import { useMemo, useState } from "react";
import ToolFrame, { Field } from "@/components/tools/common/ToolFrame";

type Unit = { id: string; label: string; factor?: number; toBase?: (v: number) => number; fromBase?: (v: number) => number };

// factor = how many base units in one of this unit
const CATEGORIES: Record<string, { label: string; units: Unit[] }> = {
  length: {
    label: "Length",
    units: [
      { id: "mm", label: "Millimetre", factor: 0.001 },
      { id: "cm", label: "Centimetre", factor: 0.01 },
      { id: "m", label: "Metre", factor: 1 },
      { id: "km", label: "Kilometre", factor: 1000 },
      { id: "in", label: "Inch", factor: 0.0254 },
      { id: "ft", label: "Foot", factor: 0.3048 },
      { id: "yd", label: "Yard", factor: 0.9144 },
      { id: "mi", label: "Mile", factor: 1609.344 },
    ],
  },
  weight: {
    label: "Weight",
    units: [
      { id: "mg", label: "Milligram", factor: 0.000001 },
      { id: "g", label: "Gram", factor: 0.001 },
      { id: "kg", label: "Kilogram", factor: 1 },
      { id: "quintal", label: "Quintal", factor: 100 },
      { id: "t", label: "Tonne", factor: 1000 },
      { id: "oz", label: "Ounce", factor: 0.028349523125 },
      { id: "lb", label: "Pound", factor: 0.45359237 },
      { id: "tola", label: "Tola", factor: 0.01166380 },
    ],
  },
  area: {
    label: "Area",
    units: [
      { id: "sqft", label: "Square foot", factor: 0.09290304 },
      { id: "sqyd", label: "Square yard (gaj)", factor: 0.83612736 },
      { id: "sqm", label: "Square metre", factor: 1 },
      { id: "acre", label: "Acre", factor: 4046.8564224 },
      { id: "ha", label: "Hectare", factor: 10000 },
      { id: "sqkm", label: "Square kilometre", factor: 1000000 },
      { id: "cent", label: "Cent", factor: 40.468564224 },
      { id: "guntha", label: "Guntha", factor: 101.17141056 },
      { id: "bigha_up", label: "Bigha (UP / Rajasthan pucca, approx.)", factor: 2529.285264 },
    ],
  },
  volume: {
    label: "Volume",
    units: [
      { id: "ml", label: "Millilitre", factor: 0.001 },
      { id: "l", label: "Litre", factor: 1 },
      { id: "m3", label: "Cubic metre", factor: 1000 },
      { id: "tsp", label: "Teaspoon", factor: 0.00492892 },
      { id: "tbsp", label: "Tablespoon", factor: 0.0147868 },
      { id: "cup", label: "Cup (US)", factor: 0.236588 },
      { id: "gal", label: "Gallon (US)", factor: 3.78541 },
      { id: "galuk", label: "Gallon (UK)", factor: 4.54609 },
    ],
  },
  temperature: {
    label: "Temperature",
    units: [
      { id: "c", label: "Celsius", toBase: (v) => v, fromBase: (v) => v },
      { id: "f", label: "Fahrenheit", toBase: (v) => ((v - 32) * 5) / 9, fromBase: (v) => (v * 9) / 5 + 32 },
      { id: "k", label: "Kelvin", toBase: (v) => v - 273.15, fromBase: (v) => v + 273.15 },
    ],
  },
  speed: {
    label: "Speed",
    units: [
      { id: "mps", label: "Metre / second", factor: 1 },
      { id: "kmph", label: "Kilometre / hour", factor: 1 / 3.6 },
      { id: "mph", label: "Mile / hour", factor: 0.44704 },
      { id: "knot", label: "Knot", factor: 0.514444 },
    ],
  },
  data: {
    label: "Data",
    units: [
      { id: "b", label: "Byte", factor: 1 },
      { id: "kb", label: "Kilobyte (KB)", factor: 1024 },
      { id: "mb", label: "Megabyte (MB)", factor: 1024 ** 2 },
      { id: "gb", label: "Gigabyte (GB)", factor: 1024 ** 3 },
      { id: "tb", label: "Terabyte (TB)", factor: 1024 ** 4 },
      { id: "bit", label: "Bit", factor: 1 / 8 },
      { id: "mbit", label: "Megabit", factor: 1e6 / 8 },
    ],
  },
  time: {
    label: "Time",
    units: [
      { id: "s", label: "Second", factor: 1 },
      { id: "min", label: "Minute", factor: 60 },
      { id: "h", label: "Hour", factor: 3600 },
      { id: "d", label: "Day", factor: 86400 },
      { id: "wk", label: "Week", factor: 604800 },
      { id: "yr", label: "Year (365 d)", factor: 31536000 },
    ],
  },
};

const toBase = (u: Unit, v: number) => (u.toBase ? u.toBase(v) : v * (u.factor ?? 1));
const fromBase = (u: Unit, v: number) => (u.fromBase ? u.fromBase(v) : v / (u.factor ?? 1));

function fmt(v: number) {
  if (!Number.isFinite(v)) return "—";
  if (v !== 0 && (Math.abs(v) < 1e-6 || Math.abs(v) >= 1e12)) return v.toExponential(6);
  return Number(v.toPrecision(10)).toLocaleString(undefined, { maximumFractionDigits: 8 });
}

export default function UnitConverter() {
  const [category, setCategory] = useState("length");
  const units = CATEGORIES[category].units;
  const [fromId, setFromId] = useState(units[2]?.id ?? units[0].id);
  const [value, setValue] = useState("1");

  const from = units.find((u) => u.id === fromId) ?? units[0];
  const base = useMemo(() => toBase(from, Number(value)), [from, value]);

  return (
    <ToolFrame title="Unit Converter" description="Convert length, weight, area (including gaj, guntha and bigha), volume, temperature, speed, data and time units.">
      <div className="tm-chip-row">
        {Object.entries(CATEGORIES).map(([id, c]) => (
          <button
            key={id}
            type="button"
            className="tm-chip"
            style={id === category ? { borderColor: "#f97316", color: "#f97316" } : undefined}
            onClick={() => {
              setCategory(id);
              setFromId(CATEGORIES[id].units[Math.min(2, CATEGORIES[id].units.length - 1)].id);
            }}
          >
            {c.label}
          </button>
        ))}
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Value">
          <input className="input" type="number" value={value} onChange={(e) => setValue(e.target.value)} />
        </Field>
        <Field label="From">
          <select className="input" value={from.id} onChange={(e) => setFromId(e.target.value)}>
            {units.map((u) => <option key={u.id} value={u.id}>{u.label}</option>)}
          </select>
        </Field>
      </div>
      <div className="space-y-2">
        {units.filter((u) => u.id !== from.id).map((u) => (
          <div key={u.id} className="tm-file-row">
            <span className="flex-1 text-sm">{u.label}</span>
            <strong className="tm-mono">{value === "" ? "—" : fmt(fromBase(u, base))}</strong>
          </div>
        ))}
      </div>
      {category === "area" ? <p className="text-xs text-slate-400">Bigha, guntha and cent vary by state; values shown are common standards.</p> : null}
    </ToolFrame>
  );
}
