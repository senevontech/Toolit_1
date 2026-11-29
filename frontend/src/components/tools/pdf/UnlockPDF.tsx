"use client";

import { useState } from "react";
import ServerConvertTool, { withSuffix } from "@/components/tools/common/ServerConvertTool";

export default function UnlockPDF() {
  const [password, setPassword] = useState("");

  return (
    <ServerConvertTool
      title="Unlock PDF"
      description="Remove the password from a PDF you own, so it opens without asking for it."
      endpoint="/converter/pdf-unlock"
      accept=".pdf,application/pdf"
      extensions={[".pdf"]}
      actionLabel="Unlock PDF"
      outputName={withSuffix("unlocked", "pdf")}
      fields={{ password }}
      validate={() => (password ? null : "Enter the current password of the PDF.")}
      settings={
        <>
          <label className="tm-label" htmlFor="pdf-unlock-password">Current password</label>
          <input id="pdf-unlock-password" className="input" type="password" autoComplete="off" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password used to open the PDF" />
        </>
      }
      note="Only unlock PDFs you own or have permission to modify."
    />
  );
}
