"use client";

import ServerConvertTool, { withExt } from "@/components/tools/common/ServerConvertTool";

export default function PDFToPowerPoint() {
  return (
    <ServerConvertTool
      title="PDF to PowerPoint"
      description="Turn every page of a PDF into a PowerPoint slide (.pptx)."
      endpoint="/converter/pdf-ppt"
      accept=".pdf,application/pdf"
      extensions={[".pdf"]}
      actionLabel="Convert to PowerPoint"
      outputName={withExt("pptx")}
      note="Each PDF page becomes one slide."
    />
  );
}
