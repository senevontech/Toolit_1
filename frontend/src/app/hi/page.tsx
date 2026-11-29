import type { Metadata } from "next";
import Link from "next/link";

import { HINDI_TOOLS, HINDI_UI } from "@/lib/i18n/hi";
import { getToolBySlug } from "@/lib/tools";

export const metadata: Metadata = {
  title: HINDI_UI.indexTitle,
  description: HINDI_UI.indexDescription,
  alternates: { canonical: "/hi/", languages: { en: "/tools/", hi: "/hi/", "x-default": "/tools/" } },
  openGraph: { locale: "hi_IN", title: HINDI_UI.indexTitle, description: HINDI_UI.indexDescription, url: "/hi/" },
};

export default function HindiIndexPage() {
  return (
    <section className="px-4 pb-16 pt-14 md:px-8" lang="hi">
      <div className="mx-auto max-w-5xl">
        <h1 className="text-4xl font-extrabold tracking-tight text-slate-100 md:text-5xl">{HINDI_UI.indexTitle}</h1>
        <p className="mt-3 max-w-2xl text-base leading-relaxed text-slate-400">{HINDI_UI.indexDescription}</p>
        <div className="tm-related-grid mt-8">
          {Object.entries(HINDI_TOOLS).map(([slug, content]) => (
            <Link key={slug} href={`/hi/tools/${slug}/`} className="tm-related-card">
              <span aria-hidden className="text-2xl">{getToolBySlug(slug)?.icon}</span>
              <span>
                <span className="tm-related-card__name block">{content.name}</span>
                <span className="tm-related-card__desc block">{content.description}</span>
              </span>
            </Link>
          ))}
        </div>
        <p className="mt-8 text-sm">
          <Link href="/tools/" hrefLang="en" className="underline">All tools in English →</Link>
        </p>
      </div>
    </section>
  );
}
