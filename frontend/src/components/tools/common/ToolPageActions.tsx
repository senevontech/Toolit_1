"use client";

import { useEffect } from "react";
import { Share2, Star } from "lucide-react";
import { recordToolVisit, toggleFavourite, useUserTools } from "@/lib/userTools";

/** Favourite + share buttons on a tool page; also records the visit in "recently used". */
export default function ToolPageActions({ slug, name }: { slug: string; name: string }) {
  const { favourites } = useUserTools();
  const isFav = favourites.includes(slug);

  useEffect(() => {
    recordToolVisit(slug);
  }, [slug]);

  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: name, url });
      else await navigator.clipboard.writeText(url);
    } catch {
      // user cancelled
    }
  };

  return (
    <div className="flex flex-wrap gap-2">
      <button type="button" className="tm-fav-btn" aria-pressed={isFav} onClick={() => toggleFavourite(slug)}>
        <Star size={14} fill={isFav ? "currentColor" : "none"} />
        {isFav ? "Saved to favourites" : "Add to favourites"}
      </button>
      <button type="button" className="tm-fav-btn" onClick={share}>
        <Share2 size={14} /> Share
      </button>
    </div>
  );
}
