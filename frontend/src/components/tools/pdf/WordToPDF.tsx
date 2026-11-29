"use client";

import ServerConvertTool, { withExt } from "@/components/tools/common/ServerConvertTool";

export default function WordToPDF() {
  return (
    <ServerConvertTool
      title="Word to PDF"
      description="Convert Word documents (.doc or .docx) into a PDF that looks the same on every device."
      endpoint="/converter/word-pdf"
      accept=".doc,.docx"
      extensions={[".doc", ".docx"]}
      actionLabel="Convert to PDF"
      outputName={withExt("pdf")}
    />
  );
}
