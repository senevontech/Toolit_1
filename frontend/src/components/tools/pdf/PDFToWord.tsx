"use client";

import ServerConvertTool, { withExt } from "@/components/tools/common/ServerConvertTool";

export default function PDFToWord() {
  return (
    <ServerConvertTool
      title="PDF to Word"
      description="Convert a PDF into an editable Word document (.docx) while keeping text, images and layout as close as possible."
      endpoint="/converter/pdf-word"
      accept=".pdf,application/pdf"
      extensions={[".pdf"]}
      actionLabel="Convert to Word"
      outputName={withExt("docx")}
      note="Scanned PDFs (images of text) convert as pictures. Run OCR PDF first if you need editable text."
    />
  );
}
