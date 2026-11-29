"use client";

import ServerConvertTool, { withExt } from "@/components/tools/common/ServerConvertTool";

export default function PDFToExcel() {
  return (
    <ServerConvertTool
      title="PDF to Excel"
      description="Extract tables from a PDF into an Excel spreadsheet (.xlsx)."
      endpoint="/converter/pdf-excel"
      accept=".pdf,application/pdf"
      extensions={[".pdf"]}
      actionLabel="Convert to Excel"
      outputName={withExt("xlsx")}
      note="Works best on PDFs with real text tables. Each page becomes its own sheet."
    />
  );
}
