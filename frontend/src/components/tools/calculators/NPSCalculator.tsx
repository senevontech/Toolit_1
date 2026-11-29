"use client";

import { useState } from "react";
import CalculatorShell from "./CalculatorShell";
import NumberField from "./NumberField";
import { formatCurrency, parseNumber } from "./calculatorUtils";

export default function NPSCalculator() {
  const [monthly, setMonthly] = useState("5000");
  const [age, setAge] = useState("30");
  const [returns, setReturns] = useState("10");
  const [annuityShare, setAnnuityShare] = useState("40");
  const [annuityRate, setAnnuityRate] = useState("6");
  const [results, setResults] = useState<{ label: string; value: string }[]>([]);

  const calculate = () => {
    const P = parseNumber(monthly);
    const a = Math.floor(parseNumber(age));
    const r = parseNumber(returns) / 100 / 12;
    const share = Math.min(100, Math.max(40, parseNumber(annuityShare))) / 100;
    const ar = parseNumber(annuityRate) / 100;
    if (!(P > 0) || !(a >= 18) || a >= 60 || !(r >= 0)) {
      setResults([{ label: "Check inputs", value: "Age 18–59, contribution > 0" }]);
      return;
    }
    const months = (60 - a) * 12;
    const corpus = r === 0 ? P * months : P * ((Math.pow(1 + r, months) - 1) / r) * (1 + r);
    const invested = P * months;
    const annuityCorpus = corpus * share;
    const lumpSum = corpus - annuityCorpus;
    setResults([
      { label: "Years of investment", value: String(60 - a) },
      { label: "Total invested", value: formatCurrency(invested) },
      { label: "Corpus at 60", value: formatCurrency(corpus) },
      { label: `Tax-free lump sum (${Math.round((1 - share) * 100)}%)`, value: formatCurrency(lumpSum) },
      { label: `Annuity purchase (${Math.round(share * 100)}%)`, value: formatCurrency(annuityCorpus) },
      { label: "Estimated monthly pension", value: formatCurrency((annuityCorpus * ar) / 12) },
    ]);
  };

  return (
    <CalculatorShell
      title="NPS Calculator"
      description="Estimate your National Pension System corpus at 60, the lump sum you can withdraw and your monthly pension."
      actionLabel="Calculate NPS"
      onCalculate={calculate}
      results={results}
      note="At least 40% of the corpus must buy an annuity. Returns are market-linked and not guaranteed."
    >
      <NumberField label="Monthly contribution" value={monthly} onChange={setMonthly} suffix="₹" />
      <NumberField label="Your current age" value={age} onChange={setAge} suffix="yrs" />
      <NumberField label="Expected annual return" value={returns} onChange={setReturns} suffix="%" />
      <NumberField label="Annuity share" value={annuityShare} onChange={setAnnuityShare} suffix="%" hint="40% – 100%" />
      <NumberField label="Expected annuity rate" value={annuityRate} onChange={setAnnuityRate} suffix="%" />
    </CalculatorShell>
  );
}
