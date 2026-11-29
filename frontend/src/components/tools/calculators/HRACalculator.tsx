"use client";

import { useState } from "react";
import CalculatorShell from "./CalculatorShell";
import NumberField from "./NumberField";
import { formatCurrency, parseNumber } from "./calculatorUtils";

export default function HRACalculator() {
  const [basic, setBasic] = useState("");
  const [da, setDa] = useState("0");
  const [hra, setHra] = useState("");
  const [rent, setRent] = useState("");
  const [metro, setMetro] = useState(true);
  const [results, setResults] = useState<{ label: string; value: string }[]>([]);

  const calculate = () => {
    // all inputs are yearly amounts
    const salary = (parseNumber(basic) || 0) + (parseNumber(da) || 0);
    const received = parseNumber(hra);
    const paid = parseNumber(rent);
    if (!(salary > 0) || !(received >= 0) || !(paid >= 0)) {
      setResults([]);
      return;
    }
    const a = received;
    const b = Math.max(0, paid - 0.1 * salary);
    const c = (metro ? 0.5 : 0.4) * salary;
    const exempt = Math.min(a, b, c);
    setResults([
      { label: "Actual HRA received", value: formatCurrency(a) },
      { label: "Rent paid − 10% of salary", value: formatCurrency(b) },
      { label: `${metro ? 50 : 40}% of salary`, value: formatCurrency(c) },
      { label: "HRA exemption (lowest)", value: formatCurrency(exempt) },
      { label: "Taxable HRA", value: formatCurrency(Math.max(0, received - exempt)) },
    ]);
  };

  return (
    <CalculatorShell
      title="HRA Exemption Calculator"
      description="Work out how much of your House Rent Allowance is tax-exempt under Section 10(13A)."
      actionLabel="Calculate HRA"
      onCalculate={calculate}
      results={results}
      note="Enter yearly amounts. HRA exemption is available only under the old tax regime. Metro cities: Delhi, Mumbai, Kolkata, Chennai."
    >
      <NumberField label="Basic salary (yearly)" value={basic} onChange={setBasic} suffix="₹" />
      <NumberField label="Dearness allowance (yearly)" value={da} onChange={setDa} suffix="₹" hint="Only DA that counts for retirement benefits" />
      <NumberField label="HRA received (yearly)" value={hra} onChange={setHra} suffix="₹" />
      <NumberField label="Rent paid (yearly)" value={rent} onChange={setRent} suffix="₹" />
      <label className="inline-flex items-center gap-2 text-sm">
        <input type="checkbox" checked={metro} onChange={(e) => setMetro(e.target.checked)} /> I live in a metro city
      </label>
    </CalculatorShell>
  );
}
