"use client";

import ServerConvertTool, { withExt } from "@/components/tools/common/ServerConvertTool";

export default function ExcelToPDF() {
  return (
    <ServerConvertTool
      title="Excel to PDF"
      description="Convert Excel spreadsheets (.xls or .xlsx) into a print-ready PDF."
      endpoint="/converter/excel-pdf"
      accept=".xls,.xlsx"
      extensions={[".xls", ".xlsx"]}
      actionLabel="Convert to PDF"
      outputName={withExt("pdf")}
      note="Set the print area in Excel first if you only need part of a sheet."
    />
  );
}
