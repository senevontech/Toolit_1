"use client";

import type { ReactNode } from "react";
import PrivacyBadge from "./PrivacyBadge";

type ToolFrameProps = {
  title: string;
  description?: string;
  children: ReactNode;
  /** show the "processed in your browser" badge (default true) */
  local?: boolean;
};

/** Standard wrapper for client-side tools: title, description, body, privacy badge. */
export default function ToolFrame({ title, description, children, local = true }: ToolFrameProps) {
  return (
    <div className="tool-container">
      <div className="space-y-6">
        <div>
          <h2 className="tool-title">{title}</h2>
          {description ? <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-400">{description}</p> : null}
        </div>
        {children}
        {local ? <PrivacyBadge mode="local" /> : null}
      </div>
    </div>
  );
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="tm-label">{label}</span>
      {children}
      {hint ? <span className="mt-1 block text-xs text-slate-400">{hint}</span> : null}
    </label>
  );
}
