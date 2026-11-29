"use client";

import { useState } from "react";
import CalculatorShell from "./CalculatorShell";
import NumberField from "./NumberField";
import { calculateMonthlyEmi, formatCurrency, parseNumber } from "./calculatorUtils";

export default function HomeLoanEligibilityCalculator() {
  const [income, setIncome] = useState("");
  const [existingEmi, setExistingEmi] = useState("0");
  const [rate, setRate] = useState("8.5");
  const [years, setYears] = useState("20");
  const [foir, setFoir] = useState("50");
  const [results, setResults] = useState<{ label: string; value: string }[]>([]);

  const calculate = () => {
    const inc = parseNumber(income);
    const emi = parseNumber(existingEmi) || 0;
    const r = parseNumber(rate);
    const n = Math.round(parseNumber(years) * 12);
    const f = parseNumber(foir) / 100;
    if (!(inc > 0) || !(r > 0) || !(n > 0) || !(f > 0)) {
      setResults([]);
      return;
    }
    const affordableEmi = Math.max(0, inc * f - emi);
    // EMI for ₹1 tells us how much principal each rupee of EMI supports
    const perRupee = calculateMonthlyEmi(1, r, n);
    const loan = affordableEmi / perRupee;
    setResults([
      { label: "Max EMI you can afford", value: formatCurrency(affordableEmi) },
      { label: "Eligible loan amount", value: formatCurrency(loan) },
      { label: "Total interest payable", value: formatCurrency(affordableEmi * n - loan) },
      { label: "Property value (at 80% LTV)", value: formatCurrency(loan / 0.8) },
    ]);
  };

  return (
    <CalculatorShell
      title="Home Loan Eligibility Calculator"
      description="Find out how much home loan you can get based on your income, existing EMIs, interest rate and tenure."
      actionLabel="Check Eligibility"
      onCalculate={calculate}
      results={results}
      note="Banks typically allow total EMIs of 40–60% of net monthly income (FOIR). Actual eligibility also depends on credit score, age and employer."
    >
      <NumberField label="Net monthly income" value={income} onChange={setIncome} suffix="₹" />
      <NumberField label="Existing EMIs per month" value={existingEmi} onChange={setExistingEmi} suffix="₹" />
      <NumberField label="Interest rate" value={rate} onChange={setRate} suffix="%" />
      <NumberField label="Loan tenure" value={years} onChange={setYears} suffix="yrs" />
      <NumberField label="FOIR (share of income for EMIs)" value={foir} onChange={setFoir} suffix="%" />
    </CalculatorShell>
  );
}
