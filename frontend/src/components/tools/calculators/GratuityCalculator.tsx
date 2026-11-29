"use client";

import { useState } from "react";
import CalculatorShell from "./CalculatorShell";
import NumberField from "./NumberField";
import { formatCurrency, parseNumber } from "./calculatorUtils";

const TAX_FREE_LIMIT = 2000000; // ₹20 lakh

export default function GratuityCalculator() {
  const [salary, setSalary] = useState("");
  const [years, setYears] = useState("");
  const [months, setMonths] = useState("0");
  const [covered, setCovered] = useState(true);
  const [results, setResults] = useState<{ label: string; value: string }[]>([]);

  const calculate = () => {
    const s = parseNumber(salary);
    const y = Math.floor(parseNumber(years));
    const m = Math.floor(parseNumber(months) || 0);
    if (!(s > 0) || !(y >= 0)) {
      setResults([]);
      return;
    }
    // Covered under the Act: 15/26 × last salary × years (6+ months rounds up).
    // Not covered: 15/30 × salary × completed years.
    const serviceYears = covered ? y + (m >= 6 ? 1 : 0) : y;
    const amount = covered ? (15 / 26) * s * serviceYears : (15 / 30) * s * serviceYears;
    setResults([
      { label: "Years counted", value: String(serviceYears) },
      { label: "Gratuity amount", value: formatCurrency(amount) },
      { label: "Tax-free portion", value: formatCurrency(Math.min(amount, TAX_FREE_LIMIT)) },
      ...(amount > TAX_FREE_LIMIT ? [{ label: "Taxable portion", value: formatCurrency(amount - TAX_FREE_LIMIT) }] : []),
      ...(y < 5 ? [{ label: "Eligibility", value: "Usually needs 5+ years of service" }] : []),
    ]);
  };

  return (
    <CalculatorShell
      title="Gratuity Calculator"
      description="Calculate the gratuity payable when you leave a job, under the Payment of Gratuity Act, 1972."
      actionLabel="Calculate Gratuity"
      onCalculate={calculate}
      results={results}
      note="Last drawn salary = basic + dearness allowance per month. Gratuity up to ₹20 lakh is tax-free for private-sector employees."
    >
      <NumberField label="Last drawn monthly salary (basic + DA)" value={salary} onChange={setSalary} suffix="₹" />
      <div className="grid grid-cols-2 gap-3">
        <NumberField label="Years of service" value={years} onChange={setYears} suffix="yrs" />
        <NumberField label="Extra months" value={months} onChange={setMonths} suffix="mo" />
      </div>
      <label className="inline-flex items-center gap-2 text-sm">
        <input type="checkbox" checked={covered} onChange={(e) => setCovered(e.target.checked)} /> Employer is covered under the Gratuity Act
      </label>
    </CalculatorShell>
  );
}
