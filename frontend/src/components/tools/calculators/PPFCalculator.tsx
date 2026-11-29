"use client";

import { useState } from "react";
import CalculatorShell from "./CalculatorShell";
import NumberField from "./NumberField";
import { formatCurrency, parseNumber } from "./calculatorUtils";

export default function PPFCalculator() {
  const [yearly, setYearly] = useState("150000");
  const [rate, setRate] = useState("7.1");
  const [years, setYears] = useState("15");
  const [results, setResults] = useState<{ label: string; value: string }[]>([]);

  const calculate = () => {
    const P = parseNumber(yearly);
    const r = parseNumber(rate) / 100;
    const n = Math.round(parseNumber(years));
    if (!(P > 0) || !(r >= 0) || !(n >= 15) || n > 50) {
      setResults([{ label: "Check inputs", value: "Deposit > 0, tenure 15–50 years" }]);
      return;
    }
    // deposit at the start of each financial year, compounded annually
    let balance = 0;
    for (let i = 0; i < n; i += 1) balance = (balance + P) * (1 + r);
    const invested = P * n;
    setResults([
      { label: "Total invested", value: formatCurrency(invested) },
      { label: "Interest earned", value: formatCurrency(balance - invested) },
      { label: "Maturity value", value: formatCurrency(balance) },
      ...(P > 150000 ? [{ label: "Note", value: "PPF limit is ₹1.5 lakh / year" }] : []),
      ...(P < 500 ? [{ label: "Note", value: "Minimum deposit is ₹500 / year" }] : []),
    ]);
  };

  return (
    <CalculatorShell
      title="PPF Calculator"
      description="Estimate the maturity value of your Public Provident Fund with yearly deposits and annual compounding."
      actionLabel="Calculate PPF"
      onCalculate={calculate}
      results={results}
      note="Assumes deposit before 5 April each year. The PPF rate is set by the government every quarter — check the current rate."
    >
      <NumberField label="Yearly deposit" value={yearly} onChange={setYearly} suffix="₹" hint="₹500 – ₹1,50,000 per year" />
      <NumberField label="Interest rate" value={rate} onChange={setRate} suffix="%" />
      <NumberField label="Tenure" value={years} onChange={setYears} suffix="years" hint="Minimum 15 years; extendable in blocks of 5" />
    </CalculatorShell>
  );
}
