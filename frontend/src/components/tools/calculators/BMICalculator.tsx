"use client";

import { useState } from "react";
import CalculatorShell from "./CalculatorShell";
import NumberField from "./NumberField";
import { parseNumber } from "./calculatorUtils";

// WHO categories, with the lower Asian cut-offs (used by ICMR / Indian guidelines) shown alongside.
function category(bmi: number, asian: boolean) {
  const [over, obese] = asian ? [23, 25] : [25, 30];
  if (bmi < 18.5) return "Underweight";
  if (bmi < over) return "Healthy weight";
  if (bmi < obese) return "Overweight";
  return "Obese";
}

export default function BMICalculator() {
  const [unit, setUnit] = useState<"metric" | "imperial">("metric");
  const [weight, setWeight] = useState("");
  const [heightCm, setHeightCm] = useState("");
  const [feet, setFeet] = useState("");
  const [inches, setInches] = useState("");
  const [asian, setAsian] = useState(true);
  const [results, setResults] = useState<{ label: string; value: string }[]>([]);

  const calculate = () => {
    const w = parseNumber(weight);
    const kg = unit === "metric" ? w : w * 0.453592;
    const m = unit === "metric" ? parseNumber(heightCm) / 100 : ((parseNumber(feet) || 0) * 12 + (parseNumber(inches) || 0)) * 0.0254;
    if (!(kg > 0) || !(m > 0)) {
      setResults([]);
      return;
    }
    const bmi = kg / (m * m);
    const upper = asian ? 22.9 : 24.9;
    const minKg = 18.5 * m * m;
    const maxKg = upper * m * m;
    const fmt = (v: number) => (unit === "metric" ? `${v.toFixed(1)} kg` : `${(v / 0.453592).toFixed(1)} lb`);
    setResults([
      { label: "BMI", value: bmi.toFixed(1) },
      { label: "Category", value: category(bmi, asian) },
      { label: "Healthy weight range", value: `${fmt(minKg)} – ${fmt(maxKg)}` },
      ...(bmi > upper ? [{ label: "To reach healthy range", value: `lose ${fmt(kg - maxKg)}` }] : []),
      ...(bmi < 18.5 ? [{ label: "To reach healthy range", value: `gain ${fmt(minKg - kg)}` }] : []),
    ]);
  };

  return (
    <CalculatorShell
      title="BMI Calculator"
      description="Calculate your Body Mass Index and healthy weight range in kg/cm or lb/ft."
      actionLabel="Calculate BMI"
      onCalculate={calculate}
      results={results}
      note="BMI is a screening measure, not a diagnosis. Asian cut-offs (overweight from 23) are recommended for Indian adults."
    >
      <div className="tm-segmented" role="group">
        <button type="button" aria-pressed={unit === "metric"} onClick={() => setUnit("metric")}>kg / cm</button>
        <button type="button" aria-pressed={unit === "imperial"} onClick={() => setUnit("imperial")}>lb / ft</button>
      </div>
      <NumberField label="Weight" value={weight} onChange={setWeight} suffix={unit === "metric" ? "kg" : "lb"} />
      {unit === "metric" ? (
        <NumberField label="Height" value={heightCm} onChange={setHeightCm} suffix="cm" />
      ) : (
        <div className="grid grid-cols-2 gap-3">
          <NumberField label="Height (feet)" value={feet} onChange={setFeet} suffix="ft" />
          <NumberField label="Inches" value={inches} onChange={setInches} suffix="in" />
        </div>
      )}
      <label className="inline-flex items-center gap-2 text-sm">
        <input type="checkbox" checked={asian} onChange={(e) => setAsian(e.target.checked)} /> Use Asian / Indian BMI cut-offs
      </label>
    </CalculatorShell>
  );
}
