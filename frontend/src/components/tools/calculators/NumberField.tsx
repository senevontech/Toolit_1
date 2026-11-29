"use client";

type NumberFieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  suffix?: string;
  hint?: string;
  step?: string;
};

/** Labelled numeric input used by calculators. */
export default function NumberField({ label, value, onChange, placeholder, suffix, hint, step = "any" }: NumberFieldProps) {
  return (
    <label className="block">
      <span className="tm-label">{label}</span>
      <div className="relative">
        <input
          className="input"
          type="number"
          inputMode="decimal"
          step={step}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          style={suffix ? { paddingRight: "3.5rem" } : undefined}
        />
        {suffix ? (
          <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm opacity-60">{suffix}</span>
        ) : null}
      </div>
      {hint ? <span className="mt-1 block text-xs text-slate-400">{hint}</span> : null}
    </label>
  );
}
