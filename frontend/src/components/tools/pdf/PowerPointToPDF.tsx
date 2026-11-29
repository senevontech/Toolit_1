"use client";

import ServerConvertTool, { withExt } from "@/components/tools/common/ServerConvertTool";

export default function PowerPointToPDF() {
  return (
    <ServerConvertTool
      title="PowerPoint to PDF"
      description="Convert PowerPoint presentations (.ppt or .pptx) into a PDF for easy sharing."
      endpoint="/converter/ppt-pdf"
      accept=".ppt,.pptx"
      extensions={[".ppt", ".pptx"]}
      actionLabel="Convert to PDF"
      outputName={withExt("pdf")}
    />
  );
}
