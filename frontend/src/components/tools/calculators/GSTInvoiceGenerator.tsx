"use client";

import { useEffect, useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import ToolFrame, { Field } from "@/components/tools/common/ToolFrame";
import { downloadFile } from "@/lib/downloadUtils";

type Line = { description: string; hsn: string; qty: string; rate: string; gst: string };
type Party = { name: string; address: string; gstin: string; state: string };

const GST_RATES = ["0", "5", "12", "18", "28"];
const GSTIN_RE = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

const ONES = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

function twoDigits(n: number) {
  return n < 20 ? ONES[n] : `${TENS[Math.floor(n / 10)]}${n % 10 ? ` ${ONES[n % 10]}` : ""}`;
}
function threeDigits(n: number) {
  const h = Math.floor(n / 100);
  const rest = n % 100;
  return [h ? `${ONES[h]} Hundred` : "", rest ? twoDigits(rest) : ""].filter(Boolean).join(" ");
}
/** Indian numbering: crore, lakh, thousand. */
export function amountInWords(amount: number) {
  const rupees = Math.floor(amount);
  const paise = Math.round((amount - rupees) * 100);
  const parts: string[] = [];
  let n = rupees;
  const crore = Math.floor(n / 10000000);
  n %= 10000000;
  const lakh = Math.floor(n / 100000);
  n %= 100000;
  const thousand = Math.floor(n / 1000);
  n %= 1000;
  if (crore) parts.push(`${crore >= 100 ? threeDigits(crore) : twoDigits(crore)} Crore`);
  if (lakh) parts.push(`${twoDigits(lakh)} Lakh`);
  if (thousand) parts.push(`${twoDigits(thousand)} Thousand`);
  if (n) parts.push(threeDigits(n));
  const words = parts.join(" ") || "Zero";
  return `Rupees ${words}${paise ? ` and ${twoDigits(paise)} Paise` : ""} Only`;
}

const money = (v: number) => v.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function GSTInvoiceGenerator() {
  const [seller, setSeller] = useState<Party>({ name: "", address: "", gstin: "", state: "" });
  const [buyer, setBuyer] = useState<Party>({ name: "", address: "", gstin: "", state: "" });
  const [invoiceNo, setInvoiceNo] = useState("INV-001");
  const [date, setDate] = useState("");
  // set "today" after mount so the statically rendered HTML matches the first client render
  useEffect(() => setDate(new Date().toISOString().slice(0, 10)), []);
  const [interState, setInterState] = useState(false);
  const [lines, setLines] = useState<Line[]>([{ description: "", hsn: "", qty: "1", rate: "", gst: "18" }]);
  const [notes, setNotes] = useState("Thank you for your business.");

  const totals = useMemo(() => {
    const rows = lines.map((l) => {
      const taxable = (Number(l.qty) || 0) * (Number(l.rate) || 0);
      const tax = (taxable * (Number(l.gst) || 0)) / 100;
      return { ...l, taxable, tax };
    });
    const taxable = rows.reduce((s, r) => s + r.taxable, 0);
    const tax = rows.reduce((s, r) => s + r.tax, 0);
    const grand = taxable + tax;
    const rounded = Math.round(grand);
    return { rows, taxable, tax, grand, rounded, roundOff: rounded - grand };
  }, [lines]);

  const update = (i: number, key: keyof Line, value: string) => setLines((l) => l.map((x, j) => (j === i ? { ...x, [key]: value } : x)));

  const party = (label: string, p: Party, set: (p: Party) => void) => (
    <section className="neu-card space-y-3 p-5">
      <p className="font-bold">{label}</p>
      <input className="input" placeholder="Business name" value={p.name} onChange={(e) => set({ ...p, name: e.target.value })} />
      <textarea className="input" rows={2} placeholder="Address" value={p.address} onChange={(e) => set({ ...p, address: e.target.value })} />
      <div className="grid grid-cols-2 gap-3">
        <div>
          <input className="input uppercase" placeholder="GSTIN" maxLength={15} value={p.gstin} onChange={(e) => set({ ...p, gstin: e.target.value.toUpperCase() })} />
          {p.gstin && !GSTIN_RE.test(p.gstin) ? <span className="text-xs text-red-400">GSTIN format looks wrong</span> : null}
        </div>
        <input className="input" placeholder="State" value={p.state} onChange={(e) => set({ ...p, state: e.target.value })} />
      </div>
    </section>
  );

  const generatePdf = async () => {
    const pdf = await PDFDocument.create();
    const page = pdf.addPage([595.28, 841.89]);
    const font = await pdf.embedFont(StandardFonts.Helvetica);
    const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
    const W = 595.28;
    const M = 40;
    let y = 800;
    // Helvetica (WinAnsi) has no ₹ glyph, so the PDF uses "Rs."
    const text = (p: PDFPage, s: string, x: number, yy: number, size = 10, f: PDFFont = font, align: "left" | "right" = "left") => {
      const clean = s.replace(/₹/g, "Rs.").replace(/[^\x20-\x7E\n]/g, "");
      const w = f.widthOfTextAtSize(clean, size);
      p.drawText(clean, { x: align === "right" ? x - w : x, y: yy, size, font: f, color: rgb(0.1, 0.1, 0.12) });
    };
    const wrap = (s: string, max: number, size: number) => {
      const out: string[] = [];
      for (const para of s.split("\n")) {
        let line = "";
        for (const word of para.split(" ")) {
          const t = line ? `${line} ${word}` : word;
          if (font.widthOfTextAtSize(t.replace(/[^\x20-\x7E]/g, ""), size) > max && line) {
            out.push(line);
            line = word;
          } else line = t;
        }
        out.push(line);
      }
      return out;
    };

    text(page, "TAX INVOICE", W / 2 - bold.widthOfTextAtSize("TAX INVOICE", 18) / 2, y, 18, bold);
    y -= 30;
    text(page, seller.name || "Seller", M, y, 13, bold);
    text(page, `Invoice No: ${invoiceNo}`, W - M, y, 10, bold, "right");
    y -= 14;
    let sy = y;
    for (const l of wrap(seller.address, 300, 9)) { text(page, l, M, sy, 9); sy -= 12; }
    if (seller.gstin) { text(page, `GSTIN: ${seller.gstin}`, M, sy, 9, bold); sy -= 12; }
    if (seller.state) { text(page, `State: ${seller.state}`, M, sy, 9); sy -= 12; }
    text(page, `Date: ${date ? new Date(date).toLocaleDateString("en-IN") : ""}`, W - M, y, 10, font, "right");
    y = sy - 14;

    page.drawRectangle({ x: M, y: y - 70, width: W - 2 * M, height: 78, borderColor: rgb(0.8, 0.8, 0.82), borderWidth: 0.8 });
    text(page, "Bill To", M + 8, y - 6, 9, bold);
    text(page, buyer.name || "-", M + 8, y - 20, 11, bold);
    let by = y - 33;
    for (const l of wrap(buyer.address, 330, 9).slice(0, 2)) { text(page, l, M + 8, by, 9); by -= 11; }
    if (buyer.gstin) text(page, `GSTIN: ${buyer.gstin}`, W - M - 8, y - 20, 9, bold, "right");
    if (buyer.state) text(page, `Place of supply: ${buyer.state}`, W - M - 8, y - 33, 9, font, "right");
    y -= 92;

    // column left edges; numeric columns are right-aligned to the next edge
    const cols = [M, M + 22, M + 190, M + 250, M + 290, M + 360, M + 405, M + 460, W - M];
    const headers = ["#", "Description", "HSN/SAC", "Qty", "Rate", "GST %", "Tax", "Amount"];
    page.drawRectangle({ x: M, y: y - 6, width: W - 2 * M, height: 20, color: rgb(0.95, 0.95, 0.96) });
    headers.forEach((h, i) => text(page, h, i >= 3 ? cols[i + 1] - 4 : cols[i] + 4, y, 9, bold, i >= 3 ? "right" : "left"));
    y -= 20;
    totals.rows.forEach((r, i) => {
      const desc = wrap(r.description || "-", 160, 9);
      text(page, String(i + 1), cols[0] + 4, y, 9);
      desc.forEach((d, k) => text(page, d, cols[1] + 4, y - k * 11, 9));
      text(page, r.hsn, cols[2] + 4, y, 9);
      text(page, r.qty, cols[4] - 4, y, 9, font, "right");
      text(page, money(Number(r.rate) || 0), cols[5] - 4, y, 9, font, "right");
      text(page, `${r.gst}%`, cols[6] - 4, y, 9, font, "right");
      text(page, money(r.tax), cols[7] - 4, y, 9, font, "right");
      text(page, money(r.taxable + r.tax), cols[8] - 4, y, 9, font, "right");
      y -= Math.max(16, desc.length * 11 + 5);
      page.drawLine({ start: { x: M, y: y + 10 }, end: { x: W - M, y: y + 10 }, thickness: 0.4, color: rgb(0.88, 0.88, 0.9) });
    });

    y -= 8;
    const summary: Array<[string, string]> = [["Taxable value", money(totals.taxable)]];
    if (interState) summary.push(["IGST", money(totals.tax)]);
    else summary.push(["CGST", money(totals.tax / 2)], ["SGST / UTGST", money(totals.tax / 2)]);
    if (Math.abs(totals.roundOff) >= 0.005) summary.push(["Round off", money(totals.roundOff)]);
    summary.forEach(([k, v]) => {
      text(page, k, W - M - 140, y, 10);
      text(page, v, W - M - 4, y, 10, font, "right");
      y -= 15;
    });
    page.drawLine({ start: { x: W - M - 150, y: y + 10 }, end: { x: W - M, y: y + 10 }, thickness: 0.8 });
    y -= 4;
    text(page, "Grand total", W - M - 140, y, 12, bold);
    text(page, `Rs. ${money(totals.rounded)}`, W - M - 4, y, 12, bold, "right");
    y -= 24;
    for (const l of wrap(amountInWords(totals.rounded), W - 2 * M, 9)) { text(page, l, M, y, 9, bold); y -= 12; }
    y -= 10;
    for (const l of wrap(notes, W - 2 * M, 9)) { text(page, l, M, y, 9); y -= 12; }
    text(page, `For ${seller.name || "Seller"}`, W - M, 110, 10, bold, "right");
    text(page, "Authorised Signatory", W - M, 70, 9, font, "right");

    const bytes = await pdf.save();
    downloadFile(new File([bytes as BlobPart], `${invoiceNo || "invoice"}.pdf`, { type: "application/pdf" }));
  };

  return (
    <ToolFrame title="GST Invoice Generator" description="Create a GST-compliant tax invoice with CGST/SGST or IGST, HSN codes and amount in words, then download it as a PDF.">
      <div className="grid gap-4 md:grid-cols-2">
        {party("From (seller)", seller, setSeller)}
        {party("Bill to (buyer)", buyer, setBuyer)}
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        <Field label="Invoice number"><input className="input" value={invoiceNo} onChange={(e) => setInvoiceNo(e.target.value)} /></Field>
        <Field label="Invoice date"><input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
        <Field label="Supply type">
          <select className="input" value={interState ? "inter" : "intra"} onChange={(e) => setInterState(e.target.value === "inter")}>
            <option value="intra">Same state (CGST + SGST)</option>
            <option value="inter">Different state (IGST)</option>
          </select>
        </Field>
      </div>
      <section className="neu-card space-y-3 p-5">
        <p className="font-bold">Items</p>
        {lines.map((l, i) => (
          <div key={i} className="grid grid-cols-2 gap-2 md:grid-cols-[2fr_1fr_0.7fr_1fr_0.8fr_auto]">
            <input className="input col-span-2 md:col-span-1" placeholder="Description" value={l.description} onChange={(e) => update(i, "description", e.target.value)} />
            <input className="input" placeholder="HSN / SAC" value={l.hsn} onChange={(e) => update(i, "hsn", e.target.value)} />
            <input className="input" type="number" placeholder="Qty" value={l.qty} onChange={(e) => update(i, "qty", e.target.value)} />
            <input className="input" type="number" placeholder="Rate ₹" value={l.rate} onChange={(e) => update(i, "rate", e.target.value)} />
            <select className="input" value={l.gst} onChange={(e) => update(i, "gst", e.target.value)}>
              {GST_RATES.map((r) => <option key={r} value={r}>{r}%</option>)}
            </select>
            <button type="button" className="btn-ghost btn-sm" aria-label="Remove item" disabled={lines.length === 1} onClick={() => setLines((ls) => ls.filter((_, j) => j !== i))}><Trash2 size={14} /></button>
          </div>
        ))}
        <button type="button" className="btn-outline btn-sm inline-flex items-center gap-1" onClick={() => setLines((ls) => [...ls, { description: "", hsn: "", qty: "1", rate: "", gst: ls[ls.length - 1]?.gst ?? "18" }])}><Plus size={14} /> Add item</button>
      </section>
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Notes / terms"><textarea className="input" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>
        <section className="neu-card space-y-2 p-5 text-sm">
          <div className="flex justify-between"><span>Taxable value</span><span>₹{money(totals.taxable)}</span></div>
          {interState ? (
            <div className="flex justify-between"><span>IGST</span><span>₹{money(totals.tax)}</span></div>
          ) : (
            <>
              <div className="flex justify-between"><span>CGST</span><span>₹{money(totals.tax / 2)}</span></div>
              <div className="flex justify-between"><span>SGST</span><span>₹{money(totals.tax / 2)}</span></div>
            </>
          )}
          <div className="flex justify-between text-base font-bold"><span>Total</span><span>₹{money(totals.rounded)}</span></div>
          <p className="text-xs text-slate-400">{amountInWords(totals.rounded)}</p>
        </section>
      </div>
      <button type="button" className="btn" onClick={generatePdf} disabled={!totals.taxable}>Download invoice PDF</button>
    </ToolFrame>
  );
}
