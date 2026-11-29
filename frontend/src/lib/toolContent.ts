/*
 * Hand-written, tool-specific content used on tool pages:
 *  - faqs: shown on the page and emitted as FAQPage structured data
 *  - related: cross-category "next step" tools shown before same-category ones
 * Tools without an entry fall back to generic FAQs and same-category related tools.
 */

export type FAQ = { question: string; answer: string };
type ToolContent = { faqs?: FAQ[]; related?: string[] };

export const TOOL_CONTENT: Record<string, ToolContent> = {
  "merge-pdf": {
    faqs: [
      { question: "Is there a limit on how many PDFs I can merge?", answer: "No fixed limit. Files are merged in your browser, so very large batches depend only on your device's memory." },
      { question: "Can I change the order of the files?", answer: "Yes. Use the up and down arrows next to each file before merging; pages are combined in that order." },
      { question: "Will merging reduce quality?", answer: "No. Pages are copied as-is without re-compressing images or text." },
    ],
    related: ["pdf-compressor", "organize-pdf", "split-pdf", "add-page-numbers"],
  },
  "pdf-compressor": {
    faqs: [
      { question: "Which compression mode should I use?", answer: "Use Smart compression for everyday files — it keeps text selectable. Use Exact target size only when a form demands a file under a specific size such as 200 KB." },
      { question: "How much smaller will my PDF get?", answer: "Scanned and image-heavy PDFs often shrink by 50–90%. PDFs that are mostly text are already small and may shrink only a little." },
      { question: "Are my files stored?", answer: "Smart compression uploads the file to our server, processes it and deletes it immediately. Exact target size runs fully in your browser." },
    ],
    related: ["merge-pdf", "split-pdf", "jpg-to-pdf", "resize-image-to-kb"],
  },
  "pdf-to-word": {
    faqs: [
      { question: "Will the Word file keep my formatting?", answer: "Text, images, tables and basic layout are preserved. Complex multi-column designs may need small manual fixes." },
      { question: "Can it convert scanned PDFs?", answer: "Scanned pages are images, so they convert as pictures. Use Image to Text (OCR) first to extract editable text." },
    ],
    related: ["image-to-text", "word-to-pdf", "pdf-compressor", "pdf-to-txt"],
  },
  "jpg-to-pdf": {
    faqs: [
      { question: "Can I combine many photos into one PDF?", answer: "Yes. Add as many images as you like; each becomes a page in the order shown, and you can reorder them before converting." },
      { question: "Which image formats are supported?", answer: "JPG, PNG, WebP, GIF and BMP. HEIC photos from iPhone should be converted with HEIC to JPG first." },
      { question: "Is it safe for ID documents?", answer: "Yes. Images are converted entirely in your browser and are never uploaded." },
    ],
    related: ["heic-to-jpg", "pdf-compressor", "merge-pdf", "crop-image"],
  },
  "sign-pdf": {
    faqs: [
      { question: "Is this a legally valid digital signature?", answer: "It adds a visual (electronic) signature, which is accepted for many everyday documents. It is not a certificate-based Digital Signature Certificate (DSC) required for some government filings." },
      { question: "Is my document uploaded?", answer: "No. The PDF is opened, signed and saved entirely in your browser." },
      { question: "Can I sign on multiple pages?", answer: "Yes. Move between pages and place your signature, name or date on each one." },
    ],
    related: ["merge-pdf", "protect-pdf", "pdf-compressor", "background-remover"],
  },
  "protect-pdf": {
    faqs: [
      { question: "What encryption is used?", answer: "The PDF is encrypted with a password so it cannot be opened without it. Keep the password safe — it cannot be recovered." },
      { question: "Can I remove the password later?", answer: "Yes, with Unlock PDF, as long as you know the current password." },
    ],
    related: ["unlock-pdf", "sign-pdf", "merge-pdf", "add-watermark-to-pdf"],
  },
  "image-compressor": {
    faqs: [
      { question: "How much can I compress an image without visible quality loss?", answer: "Photos can usually be reduced by 50–80% with no visible difference. Lower the quality further only if you need a very small file." },
      { question: "Do I need to reach an exact KB size?", answer: "Use Resize Image to KB, which automatically finds the best quality under your size limit." },
    ],
    related: ["resize-image-to-kb", "webp-converter", "image-resizer", "crop-image"],
  },
  "resize-image-to-kb": {
    faqs: [
      { question: "How do I make a photo exactly 20 KB or 50 KB?", answer: "Choose “Under 20 KB” or type your own range, upload the photo and press Resize. The tool finds the highest quality that fits the limit." },
      { question: "Why is my file below the minimum size?", answer: "Very small or simple images cannot be made larger without adding detail. Use a higher-resolution original photo." },
    ],
    related: ["exam-photo-signature-resizer", "passport-size-image-generator", "image-compressor", "crop-image"],
  },
  "exam-photo-signature-resizer": {
    faqs: [
      { question: "Which exams are supported?", answer: "Presets cover SSC, IBPS, SBI, UPSC and NTA exams (NEET, JEE, CUET). You can also set any custom KB range and pixel size." },
      { question: "Are the sizes always correct?", answer: "Presets follow recent official notifications, but requirements can change. Always check the size and dimensions in the advertisement before uploading." },
      { question: "My signature has a grey background — what should I do?", answer: "Sign with a black pen on white paper and crop tightly with Crop Image before resizing." },
    ],
    related: ["passport-size-image-generator", "crop-image", "resize-image-to-kb", "background-remover"],
  },
  "background-remover": {
    faqs: [
      { question: "Is my photo uploaded to a server?", answer: "No. The AI model runs inside your browser. It downloads once (about 25 MB) and is then cached." },
      { question: "Which mode should I use?", answer: "AI mode works best for people, portraits and pets. Plain-background mode is instant and ideal for products on a solid backdrop." },
      { question: "Can I add a new background colour?", answer: "Yes. Choose “Custom colour” under Output — handy for blue or white ID photo backgrounds." },
    ],
    related: ["passport-size-image-generator", "crop-image", "image-compressor", "collage-maker"],
  },
  "image-to-text": {
    faqs: [
      { question: "Does it support Hindi and other Indian languages?", answer: "Yes — Hindi, Bengali, Tamil, Telugu, Marathi, Gujarati, Kannada, Malayalam, Punjabi and Urdu, plus English and several European languages." },
      { question: "Can it read scanned PDFs?", answer: "Yes. Upload a PDF and each page (up to 30) is rendered and read in your browser." },
      { question: "How can I improve accuracy?", answer: "Use a sharp, well-lit, straight image and select the correct language." },
    ],
    related: ["pdf-to-word", "pdf-to-txt", "crop-image", "word-counter"],
  },
  "heic-to-jpg": {
    faqs: [
      { question: "Why can't I open HEIC photos on Windows?", answer: "HEIC is Apple's default photo format and many Windows apps and websites don't support it. Converting to JPG makes it open everywhere." },
      { question: "Can I convert many photos at once?", answer: "Yes. Select multiple HEIC files and they download together as a ZIP." },
    ],
    related: ["jpg-to-pdf", "image-compressor", "image-resizer", "webp-converter"],
  },
  "gst-calculator": {
    faqs: [
      { question: "How is GST calculated?", answer: "For GST-exclusive prices, GST = price × rate ÷ 100. For GST-inclusive prices, GST = price × rate ÷ (100 + rate)." },
      { question: "What is the difference between CGST, SGST and IGST?", answer: "Within the same state, GST is split equally into CGST and SGST. Between states, the full amount is charged as IGST." },
    ],
    related: ["gst-invoice-generator", "discount-calculator", "income-tax-calculator", "percentage-calculator"],
  },
  "gst-invoice-generator": {
    faqs: [
      { question: "Is the invoice GST compliant?", answer: "It includes the fields required on a tax invoice: GSTINs, invoice number and date, HSN/SAC, taxable value, tax rate and split, place of supply and amount in words." },
      { question: "When should I choose IGST?", answer: "Choose IGST when the seller and buyer are in different states (inter-state supply). Use CGST + SGST within the same state." },
      { question: "Is my business data saved?", answer: "No. Everything stays in your browser; the PDF is generated on your device." },
    ],
    related: ["gst-calculator", "sign-pdf", "merge-pdf", "discount-calculator"],
  },
  "emi-calculator": {
    faqs: [
      { question: "What is the EMI formula?", answer: "EMI = P × r × (1 + r)^n ÷ ((1 + r)^n − 1), where P is the loan amount, r the monthly interest rate and n the number of months." },
      { question: "Does a longer tenure save money?", answer: "A longer tenure lowers the EMI but increases the total interest you pay." },
    ],
    related: ["loan-emi-breakdown-calculator", "home-loan-eligibility-calculator", "sip-calculator", "fd-calculator"],
  },
  "income-tax-calculator": {
    related: ["hra-calculator", "salary-in-hand-calculator", "gratuity-calculator", "ppf-calculator"],
  },
  "sip-calculator": {
    related: ["ppf-calculator", "nps-calculator", "fd-calculator", "inflation-calculator"],
  },
  "password-generator": {
    faqs: [
      { question: "Are generated passwords stored or sent anywhere?", answer: "No. Passwords are created with your browser's cryptographically secure random generator and never leave your device." },
      { question: "How long should a password be?", answer: "At least 12–16 characters with mixed character types. Longer is always stronger." },
    ],
    related: ["hash-generator", "uuid-generator", "protect-pdf", "base64-tool"],
  },
  "json-formatter": {
    related: ["csv-json-converter", "yaml-json-converter", "jwt-decoder", "diff-checker"],
  },
  "word-counter": {
    faqs: [
      { question: "How is reading time calculated?", answer: "Reading time assumes about 225 words per minute; speaking time assumes about 140 words per minute." },
      { question: "Does it count Hindi and other scripts?", answer: "Yes. Words are counted by spaces, so it works for Hindi and other Indian languages too." },
    ],
    related: ["case-converter", "keyword-density-checker", "remove-duplicate-lines", "text-to-speech"],
  },
  "video-to-mp3": {
    related: ["audio-cutter", "audio-converter", "video-cutter", "mute-video"],
  },
  "video-compressor": {
    related: ["video-cutter", "video-to-gif", "mute-video", "screen-recorder"],
  },
  "screen-recorder": {
    faqs: [
      { question: "Is there a time limit or watermark?", answer: "No. Recording is free, unlimited and watermark-free. Very long recordings are limited only by your device's memory." },
      { question: "Can I record system audio?", answer: "Yes in Chrome and Edge when sharing a tab or the whole screen — tick “Share audio” in the browser's dialog." },
    ],
    related: ["video-compressor", "video-cutter", "video-to-gif", "mute-video"],
  },
  "qr-generator": {
    related: ["utm-builder", "url-parser", "favicon-generator", "password-generator"],
  },
  "meta-tag-generator": {
    related: ["serp-preview", "og-generator", "schema-markup-generator", "sitemap-generator"],
  },
};
