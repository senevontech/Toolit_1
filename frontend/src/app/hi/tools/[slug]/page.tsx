import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Server, ShieldCheck } from "lucide-react";

import JsonLd from "@/components/seo/JsonLd";
import ToolRenderer from "@/components/tools/ToolRenderer";
import { HINDI_TOOLS, HINDI_UI } from "@/lib/i18n/hi";
import { absoluteUrl, buildBreadcrumbStructuredData, siteName } from "@/lib/seo";
import { getToolBySlug } from "@/lib/tools";

export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(HINDI_TOOLS).map((slug) => ({ slug }));
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const content = HINDI_TOOLS[params.slug];
  if (!content) return { title: "Not found", robots: { index: false } };
  const path = `/hi/tools/${params.slug}/`;
  return {
    title: content.title,
    description: content.description,
    alternates: {
      canonical: path,
      languages: { en: `/tools/${params.slug}/`, hi: path, "x-default": `/tools/${params.slug}/` },
    },
    openGraph: {
      type: "website",
      locale: "hi_IN",
      siteName,
      title: content.title,
      description: content.description,
      url: path,
      images: [{ url: `/og/${params.slug}.jpg`, width: 1200, height: 630 }],
    },
    twitter: { card: "summary_large_image", title: content.title, description: content.description, images: [`/og/${params.slug}.jpg`] },
  };
}

export default function HindiToolPage({ params }: { params: { slug: string } }) {
  const content = HINDI_TOOLS[params.slug];
  const tool = getToolBySlug(params.slug);
  if (!content || !tool) notFound();

  return (
    <div className="tool-page" lang="hi">
      <JsonLd
        data={[
          buildBreadcrumbStructuredData([
            { name: HINDI_UI.home, path: "/hi/" },
            { name: content.name, path: `/hi/tools/${tool.slug}/` },
          ]),
          {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            inLanguage: "hi",
            mainEntity: content.faqs.map((faq) => ({
              "@type": "Question",
              name: faq.question,
              acceptedAnswer: { "@type": "Answer", text: faq.answer },
            })),
          },
          {
            "@context": "https://schema.org",
            "@type": "WebApplication",
            name: content.name,
            inLanguage: "hi",
            url: absoluteUrl(`/hi/tools/${tool.slug}/`),
            applicationCategory: "UtilitiesApplication",
            operatingSystem: "Any",
            offers: { "@type": "Offer", price: "0", priceCurrency: "INR" },
          },
        ]}
      />
      <div className="tool-page__shell">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href="/hi/" className="tool-page__back btn-ghost btn-sm">
            <ArrowLeft size={14} /> {HINDI_UI.allTools}
          </Link>
          <Link href={`/tools/${tool.slug}/`} hrefLang="en" className="btn-ghost btn-sm">
            {HINDI_UI.englishVersion}
          </Link>
        </div>

        <section className="tool-page__hero neu-card" style={{ marginBottom: "1rem" }}>
          <div className="tool-page__hero-copy">
            <h1 className="tool-page__title tool-page__title--compact">{content.title}</h1>
            <p className="tool-page__subtitle" style={{ marginTop: "0.45rem" }}>{content.description}</p>
            <div className="tool-page__meta-row">
              <span className="tool-page__meta-pill">{HINDI_UI.free}</span>
              <span className="tool-page__meta-pill inline-flex items-center gap-1">
                {tool.processing === "server" ? <Server size={12} /> : <ShieldCheck size={12} />}
                {tool.processing === "server" ? HINDI_UI.privacyServer : HINDI_UI.privacyLocal}
              </span>
            </div>
          </div>
        </section>

        <section className="tool-page__workspace neu-card">
          <div className="tool-page__workspace-body">
            <ToolRenderer slug={tool.slug} />
          </div>
        </section>

        <section className="neu-card mt-6 p-6 md:p-8">
          <h2 className="text-2xl font-extrabold text-slate-100">{HINDI_UI.howTo}</h2>
          <ol className="mt-3 space-y-3 text-sm leading-7 text-slate-400">
            {content.steps.map((step, index) => (
              <li key={step} className="rounded-2xl bg-slate-700/40 px-4 py-3">
                {index + 1}. {step}
              </li>
            ))}
          </ol>
        </section>

        <section className="neu-card mt-6 p-6 md:p-8">
          <h2 className="text-2xl font-extrabold text-slate-100">{HINDI_UI.faq}</h2>
          <div className="mt-4 space-y-4">
            {content.faqs.map((faq) => (
              <article key={faq.question} className="rounded-2xl bg-slate-700/40 px-4 py-4">
                <h3 className="text-base font-bold text-slate-100">{faq.question}</h3>
                <p className="mt-2 text-sm leading-7 text-slate-400">{faq.answer}</p>
              </article>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
