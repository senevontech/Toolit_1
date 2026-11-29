"use client";

import { useMemo, useState } from "react";
import CopyButton from "@/components/tools/common/CopyButton";
import ToolFrame, { Field } from "@/components/tools/common/ToolFrame";

type SchemaType = "Organization" | "LocalBusiness" | "Article" | "Product" | "FAQPage" | "BreadcrumbList" | "Event";

const TYPES: SchemaType[] = ["Organization", "LocalBusiness", "Article", "Product", "FAQPage", "BreadcrumbList", "Event"];

function clean<T extends Record<string, unknown>>(obj: T): T {
  return Object.fromEntries(
    Object.entries(obj).filter(([, v]) => v !== "" && v !== undefined && !(Array.isArray(v) && v.length === 0))
  ) as T;
}

export default function SchemaMarkupGenerator() {
  const [type, setType] = useState<SchemaType>("Organization");
  const [f, setF] = useState<Record<string, string>>({});
  const [faqs, setFaqs] = useState([{ q: "", a: "" }]);
  const [crumbs, setCrumbs] = useState([{ name: "Home", url: "https://example.com/" }]);
  const set = (key: string) => (e: { target: { value: string } }) => setF((p) => ({ ...p, [key]: e.target.value }));
  const v = (key: string) => f[key] ?? "";

  const schema = useMemo(() => {
    const base = { "@context": "https://schema.org", "@type": type };
    switch (type) {
      case "Organization":
        return clean({ ...base, name: v("name"), url: v("url"), logo: v("logo"), email: v("email"), telephone: v("phone"), sameAs: v("sameAs").split(/\s+/).filter(Boolean) });
      case "LocalBusiness":
        return clean({
          ...base,
          name: v("name"),
          url: v("url"),
          image: v("logo"),
          telephone: v("phone"),
          priceRange: v("priceRange"),
          address: clean({ "@type": "PostalAddress", streetAddress: v("street"), addressLocality: v("city"), addressRegion: v("region"), postalCode: v("postal"), addressCountry: v("country") || "IN" }),
          openingHours: v("hours"),
        });
      case "Article":
        return clean({
          ...base,
          headline: v("headline"),
          image: v("image"),
          datePublished: v("published"),
          dateModified: v("modified") || v("published"),
          author: v("author") ? { "@type": "Person", name: v("author") } : "",
          publisher: v("publisher") ? clean({ "@type": "Organization", name: v("publisher"), logo: v("logo") ? { "@type": "ImageObject", url: v("logo") } : "" }) : "",
        });
      case "Product":
        return clean({
          ...base,
          name: v("name"),
          image: v("image"),
          description: v("description"),
          brand: v("brand") ? { "@type": "Brand", name: v("brand") } : "",
          sku: v("sku"),
          offers: v("price")
            ? clean({ "@type": "Offer", price: v("price"), priceCurrency: v("currency") || "INR", availability: `https://schema.org/${v("availability") || "InStock"}`, url: v("url") })
            : "",
          aggregateRating: v("rating") ? { "@type": "AggregateRating", ratingValue: v("rating"), reviewCount: v("reviews") || "1" } : "",
        });
      case "FAQPage":
        return {
          ...base,
          mainEntity: faqs.filter((x) => x.q && x.a).map((x) => ({ "@type": "Question", name: x.q, acceptedAnswer: { "@type": "Answer", text: x.a } })),
        };
      case "BreadcrumbList":
        return {
          ...base,
          itemListElement: crumbs.filter((c) => c.name).map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: c.url })),
        };
      case "Event":
        return clean({
          ...base,
          name: v("name"),
          startDate: v("start"),
          endDate: v("end"),
          eventAttendanceMode: `https://schema.org/${v("mode") || "OfflineEventAttendanceMode"}`,
          location: v("venue") ? clean({ "@type": "Place", name: v("venue"), address: v("city") }) : "",
          image: v("image"),
          description: v("description"),
          offers: v("price") ? { "@type": "Offer", price: v("price"), priceCurrency: v("currency") || "INR", url: v("url") } : "",
        });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type, f, faqs, crumbs]);

  const code = `<script type="application/ld+json">\n${JSON.stringify(schema, null, 2)}\n</script>`;
  const input = (key: string, label: string, placeholder = "", typeAttr = "text") => (
    <Field key={key} label={label}>
      <input className="input" type={typeAttr} value={v(key)} onChange={set(key)} placeholder={placeholder} />
    </Field>
  );

  const fields: Record<SchemaType, JSX.Element[]> = {
    Organization: [input("name", "Organisation name"), input("url", "Website URL", "https://"), input("logo", "Logo URL"), input("email", "Email"), input("phone", "Phone", "+91-"), input("sameAs", "Social profile URLs (space separated)")],
    LocalBusiness: [input("name", "Business name"), input("url", "Website URL"), input("logo", "Image URL"), input("phone", "Phone"), input("street", "Street address"), input("city", "City"), input("region", "State"), input("postal", "PIN code"), input("country", "Country code", "IN"), input("priceRange", "Price range", "₹₹"), input("hours", "Opening hours", "Mo-Sa 10:00-20:00")],
    Article: [input("headline", "Headline"), input("image", "Image URL"), input("author", "Author name"), input("publisher", "Publisher"), input("logo", "Publisher logo URL"), input("published", "Date published", "", "date"), input("modified", "Date modified", "", "date")],
    Product: [input("name", "Product name"), input("image", "Image URL"), input("description", "Description"), input("brand", "Brand"), input("sku", "SKU"), input("price", "Price"), input("currency", "Currency", "INR"), input("url", "Product URL"), input("rating", "Average rating (1-5)"), input("reviews", "Review count")],
    FAQPage: [],
    BreadcrumbList: [],
    Event: [input("name", "Event name"), input("start", "Start", "", "datetime-local"), input("end", "End", "", "datetime-local"), input("venue", "Venue"), input("city", "City / address"), input("image", "Image URL"), input("description", "Description"), input("price", "Ticket price"), input("url", "Ticket URL")],
  };

  return (
    <ToolFrame title="Schema Markup Generator" description="Create JSON-LD structured data for Google rich results: Organization, Local Business, Article, Product, FAQ, Breadcrumb and Event.">
      <div className="tm-chip-row">
        {TYPES.map((t) => (
          <button key={t} type="button" className="tm-chip" style={t === type ? { borderColor: "#f97316", color: "#f97316" } : undefined} onClick={() => setType(t)}>{t}</button>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-3">
          {fields[type]}
          {type === "FAQPage" ? (
            <>
              {faqs.map((item, i) => (
                <div key={i} className="neu-card space-y-2 p-4">
                  <input className="input" value={item.q} placeholder={`Question ${i + 1}`} onChange={(e) => setFaqs((list) => list.map((x, j) => (j === i ? { ...x, q: e.target.value } : x)))} />
                  <textarea className="input" rows={2} value={item.a} placeholder="Answer" onChange={(e) => setFaqs((list) => list.map((x, j) => (j === i ? { ...x, a: e.target.value } : x)))} />
                </div>
              ))}
              <button type="button" className="btn-outline btn-sm" onClick={() => setFaqs((l) => [...l, { q: "", a: "" }])}>+ Add question</button>
            </>
          ) : null}
          {type === "BreadcrumbList" ? (
            <>
              {crumbs.map((c, i) => (
                <div key={i} className="grid grid-cols-2 gap-2">
                  <input className="input" value={c.name} placeholder="Name" onChange={(e) => setCrumbs((l) => l.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} />
                  <input className="input" value={c.url} placeholder="URL" onChange={(e) => setCrumbs((l) => l.map((x, j) => (j === i ? { ...x, url: e.target.value } : x)))} />
                </div>
              ))}
              <button type="button" className="btn-outline btn-sm" onClick={() => setCrumbs((l) => [...l, { name: "", url: "" }])}>+ Add level</button>
            </>
          ) : null}
        </div>
        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="tm-label">Paste this into your page&apos;s &lt;head&gt;</span>
            <CopyButton value={code} />
          </div>
          <textarea className="input tm-mono" rows={22} value={code} readOnly />
          <p className="mt-2 text-xs text-slate-400">Validate with Google&apos;s Rich Results Test before publishing.</p>
        </div>
      </div>
    </ToolFrame>
  );
}
