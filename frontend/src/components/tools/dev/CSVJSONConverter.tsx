"use client";

import { useState } from "react";
import TextToolShell from "@/components/tools/common/TextToolShell";

/** RFC 4180 CSV parser (quoted fields, escaped quotes, newlines inside quotes). */
export function parseCSV(text: string, delimiter: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i += 1) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else inQuotes = false;
      } else field += c;
    } else if (c === '"') inQuotes = true;
    else if (c === delimiter) {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i += 1;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else field += c;
  }
  if (field || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((cell) => cell !== ""));
}

function inferValue(value: string): unknown {
  if (value === "") return "";
  if (value === "true") return true;
  if (value === "false") return false;
  if (value === "null") return null;
  if (/^-?(0|[1-9]\d*)(\.\d+)?([eE][+-]?\d+)?$/.test(value) && value.length < 16) return Number(value);
  return value;
}

function csvEscape(value: unknown, delimiter: string) {
  const s = value === null || value === undefined ? "" : typeof value === "object" ? JSON.stringify(value) : String(value);
  return /["\n\r]/.test(s) || s.includes(delimiter) ? `"${s.replace(/"/g, '""')}"` : s;
}

export default function CSVJSONConverter() {
  const [direction, setDirection] = useState<"csv-json" | "json-csv">("csv-json");
  const [delimiter, setDelimiter] = useState(",");
  const [header, setHeader] = useState(true);
  const [types, setTypes] = useState(true);

  return (
    <TextToolShell
      key={direction}
      title="CSV ↔ JSON Converter"
      description="Convert CSV spreadsheets to JSON arrays and JSON back to CSV, with support for quoted fields and custom delimiters."
      placeholder={direction === "csv-json" ? "name,age,city\nAsha,29,Pune\nRavi,34,Delhi" : '[{"name":"Asha","age":29}]'}
      inputLabel={direction === "csv-json" ? "CSV" : "JSON"}
      outputLabel={direction === "csv-json" ? "JSON" : "CSV"}
      downloadName={direction === "csv-json" ? "data.json" : "data.csv"}
      controls={
        <div className="flex flex-wrap items-center gap-4 text-sm">
          <div className="tm-segmented" role="group">
            <button type="button" aria-pressed={direction === "csv-json"} onClick={() => setDirection("csv-json")}>CSV → JSON</button>
            <button type="button" aria-pressed={direction === "json-csv"} onClick={() => setDirection("json-csv")}>JSON → CSV</button>
          </div>
          <label className="inline-flex items-center gap-2">
            Delimiter
            <select className="input !w-auto !py-1.5" value={delimiter} onChange={(e) => setDelimiter(e.target.value)}>
              <option value=",">Comma ,</option>
              <option value=";">Semicolon ;</option>
              <option value={"\t"}>Tab</option>
              <option value="|">Pipe |</option>
            </select>
          </label>
          {direction === "csv-json" ? (
            <>
              <label className="inline-flex items-center gap-2"><input type="checkbox" checked={header} onChange={(e) => setHeader(e.target.checked)} /> First row is header</label>
              <label className="inline-flex items-center gap-2"><input type="checkbox" checked={types} onChange={(e) => setTypes(e.target.checked)} /> Detect numbers & booleans</label>
            </>
          ) : null}
        </div>
      }
      transform={(input) => {
        if (direction === "csv-json") {
          const rows = parseCSV(input, delimiter);
          const conv = (v: string) => (types ? inferValue(v) : v);
          if (!header) return { output: JSON.stringify(rows.map((r) => r.map(conv)), null, 2) };
          const [head, ...body] = rows;
          if (!head) return { output: "[]" };
          return {
            output: JSON.stringify(
              body.map((r) => Object.fromEntries(head.map((key, i) => [key || `column${i + 1}`, conv(r[i] ?? "")]))),
              null,
              2
            ),
          };
        }
        let data: unknown;
        try {
          data = JSON.parse(input);
        } catch (error) {
          return { error: `Invalid JSON: ${(error as Error).message}` };
        }
        const list = Array.isArray(data) ? data : [data];
        if (list.every((item) => Array.isArray(item))) {
          return { output: (list as unknown[][]).map((r) => r.map((v) => csvEscape(v, delimiter)).join(delimiter)).join("\n") };
        }
        const keys = [...new Set(list.flatMap((item) => (item && typeof item === "object" ? Object.keys(item) : [])))];
        const lines = [keys.map((k) => csvEscape(k, delimiter)).join(delimiter)];
        for (const item of list as Record<string, unknown>[]) {
          lines.push(keys.map((k) => csvEscape(item?.[k], delimiter)).join(delimiter));
        }
        return { output: lines.join("\n") };
      }}
    />
  );
}
