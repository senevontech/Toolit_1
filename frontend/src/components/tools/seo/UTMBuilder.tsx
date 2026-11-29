"use client";

import { useMemo, useState } from "react";
import CopyButton from "@/components/tools/common/CopyButton";
import ToolFrame, { Field } from "@/components/tools/common/ToolFrame";

const PRESETS: Record<string, { source: string; medium: string }> = {
  Facebook: { source: "facebook", medium: "social" },
  Instagram: { source: "instagram", medium: "social" },
  WhatsApp: { source: "whatsapp", medium: "messaging" },
  "Google Ads": { source: "google", medium: "cpc" },
  Newsletter: { source: "newsletter", medium: "email" },
  YouTube: { source: "youtube", medium: "video" },
};

export default function UTMBuilder() {
  const [url, setUrl] = useState("");
  const [source, setSource] = useState("");
  const [medium, setMedium] = useState("");
  const [campaign, setCampaign] = useState("");
  const [term, setTerm] = useState("");
  const [content, setContent] = useState("");
  const [lowercase, setLowercase] = useState(true);

  const result = useMemo(() => {
    if (!url) return { value: "", error: "" };
    let u: URL;
    try {
      u = new URL(/^https?:\/\//i.test(url) ? url : `https://${url}`);
    } catch {
      return { value: "", error: "Enter a valid website URL." };
    }
    const norm = (s: string) => {
      const t = s.trim().replace(/\s+/g, "_");
      return lowercase ? t.toLowerCase() : t;
    };
    const params: Array<[string, string]> = [
      ["utm_source", source],
      ["utm_medium", medium],
      ["utm_campaign", campaign],
      ["utm_term", term],
      ["utm_content", content],
    ];
    for (const [key, value] of params) {
      if (value.trim()) u.searchParams.set(key, norm(value));
      else u.searchParams.delete(key);
    }
    const missing = !source.trim() || !medium.trim() || !campaign.trim();
    return { value: u.toString(), error: missing ? "Source, medium and campaign are recommended for every link." : "" };
  }, [url, source, medium, campaign, term, content, lowercase]);

  return (
    <ToolFrame title="UTM Link Builder" description="Add UTM tracking parameters to links so Google Analytics shows exactly which campaign, post or ad brought each visitor.">
      <Field label="Website URL *"><input className="input" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://example.com/landing-page" /></Field>
      <div>
        <p className="tm-label">Quick fill</p>
        <div className="tm-chip-row">
          {Object.entries(PRESETS).map(([name, p]) => (
            <button key={name} type="button" className="tm-chip" onClick={() => { setSource(p.source); setMedium(p.medium); }}>{name}</button>
          ))}
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Campaign source *" hint="Where the traffic comes from, e.g. facebook, newsletter"><input className="input" value={source} onChange={(e) => setSource(e.target.value)} /></Field>
        <Field label="Campaign medium *" hint="Marketing channel, e.g. social, cpc, email"><input className="input" value={medium} onChange={(e) => setMedium(e.target.value)} /></Field>
        <Field label="Campaign name *" hint="e.g. diwali_sale_2026"><input className="input" value={campaign} onChange={(e) => setCampaign(e.target.value)} /></Field>
        <Field label="Campaign term" hint="Paid keywords (optional)"><input className="input" value={term} onChange={(e) => setTerm(e.target.value)} /></Field>
        <Field label="Campaign content" hint="To tell ads or links apart (optional)"><input className="input" value={content} onChange={(e) => setContent(e.target.value)} /></Field>
      </div>
      <label className="inline-flex items-center gap-2 text-sm"><input type="checkbox" checked={lowercase} onChange={(e) => setLowercase(e.target.checked)} /> Convert values to lowercase and replace spaces with _</label>
      {result.value ? (
        <div className="neu-card space-y-3 p-5">
          <code className="tm-mono block break-all">{result.value}</code>
          <CopyButton value={result.value} label="Copy link" />
        </div>
      ) : null}
      {result.error ? <p className="tm-error">{result.error}</p> : null}
    </ToolFrame>
  );
}
