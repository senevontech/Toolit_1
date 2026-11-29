"use client";

import { useState } from "react";
import CalculatorShell from "./CalculatorShell";
import NumberField from "./NumberField";
import { formatCurrency, parseNumber } from "./calculatorUtils";

export default function TipSplitCalculator() {
  const [bill, setBill] = useState("");
  const [tip, setTip] = useState("10");
  const [people, setPeople] = useState("2");
  const [roundUp, setRoundUp] = useState(false);
  const [results, setResults] = useState<{ label: string; value: string }[]>([]);

  const calculate = () => {
    const b = parseNumber(bill);
    const t = parseNumber(tip) || 0;
    const n = Math.max(1, Math.floor(parseNumber(people) || 1));
    if (!(b > 0)) {
      setResults([]);
      return;
    }
    const tipAmount = (b * t) / 100;
    const total = b + tipAmount;
    let each = total / n;
    if (roundUp) each = Math.ceil(each);
    setResults([
      { label: "Tip", value: formatCurrency(tipAmount) },
      { label: "Total bill", value: formatCurrency(total) },
      { label: `Each of ${n} pays`, value: formatCurrency(each) },
      ...(roundUp ? [{ label: "Extra from rounding", value: formatCurrency(each * n - total) }] : []),
    ]);
  };

  return (
    <CalculatorShell title="Tip & Bill Split Calculator" description="Add a tip and split a restaurant or group bill evenly between friends." actionLabel="Split Bill" onCalculate={calculate} results={results}>
      <NumberField label="Bill amount" value={bill} onChange={setBill} suffix="₹" />
      <NumberField label="Tip" value={tip} onChange={setTip} suffix="%" />
      <div className="tm-chip-row">
        {[0, 5, 10, 15, 20].map((v) => (
          <button key={v} type="button" className="tm-chip" onClick={() => setTip(String(v))}>{v}%</button>
        ))}
      </div>
      <NumberField label="Number of people" value={people} onChange={setPeople} step="1" />
      <label className="inline-flex items-center gap-2 text-sm">
        <input type="checkbox" checked={roundUp} onChange={(e) => setRoundUp(e.target.checked)} /> Round each share up to the nearest rupee
      </label>
    </CalculatorShell>
  );
}
