"use client";

import { useEffect, useState } from "react";
import { marked } from "marked";
import CopyButton from "@/components/tools/common/CopyButton";
import ToolFrame from "@/components/tools/common/ToolFrame";
import { downloadFile } from "@/lib/downloadUtils";

const SAMPLE = `# Hello Markdown

Write **bold**, *italic* and \`inline code\`.

- Lists
- [Links](https://toolmitra.com)

| Tool | Category |
|------|----------|
| Merge PDF | Documents |

> Tip: everything renders live in your browser.
`;

export default function MarkdownPreview() {
  const [markdown, setMarkdown] = useState(SAMPLE);
  const [html, setHtml] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const raw = await marked.parse(markdown, { gfm: true, breaks: false });
      // sanitise so pasted markdown cannot run scripts in this page
      const { default: DOMPurify } = await import("dompurify");
      if (!cancelled) setHtml(DOMPurify.sanitize(raw));
    })();
    return () => {
      cancelled = true;
    };
  }, [markdown]);

  return (
    <ToolFrame title="Markdown Preview" description="Write Markdown and see the formatted result instantly. Copy the HTML or download it as a file.">
      <div className="grid gap-4 lg:grid-cols-2">
        <textarea className="input tm-mono" rows={22} value={markdown} onChange={(e) => setMarkdown(e.target.value)} spellCheck={false} />
        <div className="neu-card tm-markdown overflow-auto p-5" style={{ maxHeight: "36rem" }} dangerouslySetInnerHTML={{ __html: html }} />
      </div>
      <div className="flex flex-wrap gap-3">
        <CopyButton value={html} label="Copy HTML" />
        <button type="button" className="btn-ghost btn-sm" onClick={() => downloadFile(new Blob([markdown], { type: "text/markdown" }), "document.md")}>Download .md</button>
        <button
          type="button"
          className="btn-ghost btn-sm"
          onClick={() =>
            downloadFile(
              new Blob([`<!doctype html><html><head><meta charset="utf-8"><title>Document</title></head><body>\n${html}\n</body></html>`], { type: "text/html" }),
              "document.html"
            )
          }
        >
          Download .html
        </button>
      </div>
    </ToolFrame>
  );
}
