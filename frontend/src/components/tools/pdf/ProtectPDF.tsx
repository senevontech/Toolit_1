"use client";

import { useState } from "react";
import ServerConvertTool, { withSuffix } from "@/components/tools/common/ServerConvertTool";

export default function ProtectPDF() {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");

  return (
    <ServerConvertTool
      title="Protect PDF"
      description="Add a password to a PDF so only people who know it can open the file."
      endpoint="/converter/pdf-protect"
      accept=".pdf,application/pdf"
      extensions={[".pdf"]}
      actionLabel="Protect PDF"
      outputName={withSuffix("protected", "pdf")}
      fields={{ password }}
      validate={() => {
        if (password.length < 4) return "Use a password with at least 4 characters.";
        if (password !== confirm) return "The two passwords do not match.";
        return null;
      }}
      settings={
        <>
          <label className="tm-label" htmlFor="pdf-password">Password</label>
          <input id="pdf-password" className="input" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter a password" />
          <input className="input" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="Repeat the password" aria-label="Repeat password" />
        </>
      }
      note="Keep the password safe — there is no way to recover it if you forget it."
    />
  );
}
