"use client";

import { useState } from "react";
import TextToolShell from "@/components/tools/common/TextToolShell";

function formatNode(node: Node, depth: number, indent: string): string {
  const pad = indent.repeat(depth);
  switch (node.nodeType) {
    case Node.ELEMENT_NODE: {
      const el = node as Element;
      const attrs = [...el.attributes].map((a) => ` ${a.name}="${a.value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;")}"`).join("");
      const children = [...el.childNodes].filter((c) => !(c.nodeType === Node.TEXT_NODE && !c.textContent?.trim()));
      if (!children.length) return `${pad}<${el.tagName}${attrs}/>`;
      if (children.length === 1 && children[0].nodeType === Node.TEXT_NODE) {
        return `${pad}<${el.tagName}${attrs}>${escapeText(children[0].textContent!.trim())}</${el.tagName}>`;
      }
      return [`${pad}<${el.tagName}${attrs}>`, ...children.map((c) => formatNode(c, depth + 1, indent)), `${pad}</${el.tagName}>`].join("\n");
    }
    case Node.TEXT_NODE:
      return `${pad}${escapeText(node.textContent!.trim())}`;
    case Node.CDATA_SECTION_NODE:
      return `${pad}<![CDATA[${node.textContent}]]>`;
    case Node.COMMENT_NODE:
      return `${pad}<!--${node.textContent}-->`;
    case Node.PROCESSING_INSTRUCTION_NODE: {
      const pi = node as ProcessingInstruction;
      return `${pad}<?${pi.target} ${pi.data}?>`;
    }
    default:
      return "";
  }
}

const escapeText = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export default function XMLFormatter() {
  const [indent, setIndent] = useState("  ");
  const [minify, setMinify] = useState(false);

  return (
    <TextToolShell
      title="XML Formatter"
      description="Beautify or minify XML, and validate that it is well-formed. Works for sitemaps, RSS feeds, SOAP and config files."
      placeholder={'<root><item id="1">Hello</item><item id="2"/></root>'}
      downloadName="formatted.xml"
      controls={
        <div className="flex flex-wrap items-center gap-4 text-sm">
          <div className="tm-segmented" role="group">
            <button type="button" aria-pressed={!minify} onClick={() => setMinify(false)}>Beautify</button>
            <button type="button" aria-pressed={minify} onClick={() => setMinify(true)}>Minify</button>
          </div>
          {!minify ? (
            <label className="inline-flex items-center gap-2">
              Indent
              <select className="input !w-auto !py-1.5" value={indent} onChange={(e) => setIndent(e.target.value)}>
                <option value="  ">2 spaces</option>
                <option value="    ">4 spaces</option>
                <option value={"\t"}>Tab</option>
              </select>
            </label>
          ) : null}
        </div>
      }
      transform={(input) => {
        const doc = new DOMParser().parseFromString(input, "application/xml");
        const err = doc.querySelector("parsererror");
        if (err) return { error: `Invalid XML: ${err.textContent?.split("\n").find((l) => l.trim()) ?? "parse error"}` };
        const declaration = input.trim().match(/^<\?xml[^?]*\?>/)?.[0];
        if (minify) {
          const xml = new XMLSerializer().serializeToString(doc).replace(/>\s+</g, "><").trim();
          return { output: declaration && !xml.startsWith("<?xml") ? declaration + xml : xml };
        }
        const body = [...doc.childNodes].map((n) => formatNode(n, 0, indent)).filter(Boolean).join("\n");
        return { output: declaration ? `${declaration}\n${body}` : body };
      }}
    />
  );
}
