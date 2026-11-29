"use client";

import ServerConvertTool, { withExt } from "@/components/tools/common/ServerConvertTool";

export default function WordToHTML() {
  return (
    <ServerConvertTool
      title="Word to HTML"
      description="Convert a Word document into a clean HTML file you can publish on the web."
      endpoint="/converter/word-html"
      accept=".doc,.docx"
      extensions={[".doc", ".docx"]}
      actionLabel="Convert to HTML"
      outputName={withExt("html")}
    />
  );
}
