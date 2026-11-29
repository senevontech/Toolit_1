"use client";

import { useState } from "react";
import CalculatorShell from "./CalculatorShell";
import NumberField from "./NumberField";
import { formatCurrency, parseNumber } from "./calculatorUtils";

export default function DiscountCalculator() {
  const [price, setPrice] = useState("");
  const [discount, setDiscount] = useState("");
  const [extra, setExtra] = useState("");
  const [tax, setTax] = useState("");
  const [results, setResults] = useState<{ label: string; value: string }[]>([]);

  const calculate = () => {
    const p = parseNumber(price);
    const d = parseNumber(discount) || 0;
    const e = parseNumber(extra) || 0;
    const t = parseNumber(tax) || 0;
    if (!(p > 0) || d < 0 || d > 100 || e < 0 || e > 100) {
      setResults([]);
      return;
    }
    const afterFirst = p * (1 - d / 100);
    const afterExtra = afterFirst * (1 - e / 100);
    const final = afterExtra * (1 + t / 100);
    const effective = (1 - afterExtra / p) * 100;
    setResults([
      { label: "Original price", value: formatCurrency(p) },
      { label: "You save", value: formatCurrency(p - afterExtra) },
      ...(e ? [{ label: "Effective discount", value: `${effective.toFixed(2)}% (not ${d + e}%)` }] : []),
      { label: "Price after discount", value: formatCurrency(afterExtra) },
      ...(t ? [{ label: `Final price incl. ${t}% tax`, value: formatCurrency(final) }] : []),
    ]);
  };

  return (
    <CalculatorShell
      title="Discount Calculator"
      description="Find the sale price and savings, including stacked offers like “50% + extra 20% off” and tax."
      actionLabel="Calculate"
      onCalculate={calculate}
      results={results}
    >
      <NumberField label="Original price" value={price} onChange={setPrice} suffix="₹" />
      <NumberField label="Discount" value={discount} onChange={setDiscount} suffix="%" />
      <NumberField label="Extra discount (optional)" value={extra} onChange={setExtra} suffix="%" hint="Applied after the first discount" />
      <NumberField label="Tax / GST (optional)" value={tax} onChange={setTax} suffix="%" />
    </CalculatorShell>
  );
}
