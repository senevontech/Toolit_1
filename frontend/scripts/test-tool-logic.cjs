// Unit tests (npm test) for pure logic inside the new tool components.
// Transpiles each .tsx with TypeScript, stubs all imports, and exposes internal helpers.
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const ROOT = path.join(__dirname, "..");
const ts = require("typescript");

const SRC = path.join(ROOT, "src/components/tools");

function load(rel, extraExports) {
  let code = fs.readFileSync(path.join(SRC, rel), "utf8");
  if (extraExports) code += `\nexport { ${extraExports} };`;
  const out = ts.transpileModule(code, { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React, target: ts.ScriptTarget.ES2022 } }).outputText;
  const mod = { exports: {} };
  const fakeRequire = () => new Proxy({}, { get: () => () => null });
  new Function("module", "exports", "require", out)(mod, mod.exports, fakeRequire);
  return mod.exports;
}

let failed = 0;
function eq(name, actual, expected) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (!ok) failed++;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : `\n   expected ${JSON.stringify(expected)}\n   got      ${JSON.stringify(actual)}`}`);
}

// --- MD5 vs Node crypto
const { md5 } = load("dev/HashGenerator.tsx", "md5");
for (const s of ["", "abc", "The quick brown fox jumps over the lazy dog", "x".repeat(55), "x".repeat(56), "x".repeat(64), "हिन्दी टेक्स्ट", "y".repeat(1000)]) {
  eq(`md5(${JSON.stringify(s.slice(0, 20))}${s.length > 20 ? "…" : ""} len ${s.length})`, md5(new TextEncoder().encode(s)), crypto.createHash("md5").update(s).digest("hex"));
}

// --- Amount in words (Indian numbering)
const { amountInWords } = load("calculators/GSTInvoiceGenerator.tsx");
eq("words 0", amountInWords(0), "Rupees Zero Only");
eq("words 1180", amountInWords(1180), "Rupees One Thousand One Hundred Eighty Only");
eq("words 12,34,567", amountInWords(1234567), "Rupees Twelve Lakh Thirty Four Thousand Five Hundred Sixty Seven Only");
eq("words 1,00,00,000", amountInWords(10000000), "Rupees One Crore Only");
eq("words 99.5", amountInWords(99.5), "Rupees Ninety Nine and Fifty Paise Only");

// --- CSV parser
const { parseCSV } = load("dev/CSVJSONConverter.tsx");
eq("csv basic", parseCSV("a,b\n1,2", ","), [["a", "b"], ["1", "2"]]);
eq("csv quoted", parseCSV('name,note\n"Doe, J","said ""hi""\nthere"', ","), [["name", "note"], ["Doe, J", 'said "hi"\nthere']]);
eq("csv crlf + trailing newline", parseCSV("a;b\r\n1;2\r\n", ";"), [["a", "b"], ["1", "2"]]);
eq("csv empty field", parseCSV("a,,c", ","), [["a", "", "c"]]);

// --- Colour parsing
const { parseColor } = load("dev/ColorConverter.tsx");
eq("hex short", parseColor("#f80"), { r: 255, g: 136, b: 0, a: 1 });
eq("rgb()", parseColor("rgb(10, 20, 30)"), { r: 10, g: 20, b: 30, a: 1 });
const h = parseColor("hsl(0, 100%, 50%)");
eq("hsl red", [Math.round(h.r), Math.round(h.g), Math.round(h.b)], [255, 0, 0]);
eq("invalid", parseColor("banana"), null);

// --- Cron
const cron = load("dev/CronExplainer.tsx", "expand, describe");
eq("cron */15", cron.expand("*/15", 0), [0, 15, 30, 45]);
eq("cron 1-5 dow", cron.expand("1-5", 4), [1, 2, 3, 4, 5]);
eq("cron 7 = sunday", cron.expand("7", 4), [0]);
eq("cron mon-fri names", cron.expand("mon-fri", 4), [1, 2, 3, 4, 5]);
eq("cron 5-7 dow", cron.expand("5-7", 4), [0, 5, 6]);
let threw = false;
try { cron.expand("61", 0); } catch { threw = true; }
eq("cron out of range throws", threw, true);
eq("cron describe daily 9:30", cron.describe(["30", "9", "*", "*", "*"].map(cron.expand)), "At 09:30");

console.log(failed ? `\n${failed} FAILED` : "\nall passed");
process.exit(failed ? 1 : 0);
