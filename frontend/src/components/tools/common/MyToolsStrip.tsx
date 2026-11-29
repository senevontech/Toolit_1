"use client";

import Link from "next/link";
import { Clock, Star } from "lucide-react";
import { tools } from "@/lib/tools";
import { useUserTools } from "@/lib/userTools";

const bySlug = new Map(tools.map((t) => [t.slug, t]));

/** "Favourites" and "Recently used" chips — renders nothing for first-time visitors. */
export default function MyToolsStrip({ className = "" }: { className?: string }) {
  const { favourites, recent } = useUserTools();
  const favTools = favourites.map((s) => bySlug.get(s)).filter(Boolean);
  const recentTools = recent.filter((s) => !favourites.includes(s)).map((s) => bySlug.get(s)).filter(Boolean).slice(0, 6);

  if (!favTools.length && !recentTools.length) return null;

  const row = (label: string, icon: React.ReactNode, list: typeof favTools) =>
    list.length ? (
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider opacity-70">
          {icon} {label}
        </span>
        {list.map((t) => (
          <Link key={t!.slug} href={`/tools/${t!.slug}/`} className="tm-chip">
            <span aria-hidden>{t!.icon}</span> {t!.name}
          </Link>
        ))}
      </div>
    ) : null;

  return (
    <section className={`space-y-3 ${className}`} aria-label="Your tools">
      {row("Favourites", <Star size={12} />, favTools)}
      {row("Recently used", <Clock size={12} />, recentTools)}
    </section>
  );
}
