"use client";

import { useEffect } from "react";
import Script from "next/script";

const PLAUSIBLE_DOMAIN = process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN;
const PLAUSIBLE_SRC = process.env.NEXT_PUBLIC_PLAUSIBLE_SRC || "https://plausible.io/js/script.js";
const UMAMI_SRC = process.env.NEXT_PUBLIC_UMAMI_SRC;
const UMAMI_ID = process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID;

/**
 * - Registers the service worker (offline support / installable PWA) in production.
 * - Loads privacy-friendly analytics only when configured via env vars (no cookies, no consent banner needed).
 */
export default function SiteScripts() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => undefined);
  }, []);

  return (
    <>
      {PLAUSIBLE_DOMAIN ? <Script defer data-domain={PLAUSIBLE_DOMAIN} src={PLAUSIBLE_SRC} strategy="afterInteractive" /> : null}
      {UMAMI_SRC && UMAMI_ID ? <Script defer src={UMAMI_SRC} data-website-id={UMAMI_ID} strategy="afterInteractive" /> : null}
    </>
  );
}
