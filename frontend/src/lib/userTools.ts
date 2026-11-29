"use client";

import { useCallback, useEffect, useState } from "react";

/* Per-browser "favourites" and "recently used" lists, stored in localStorage. */

const FAV_KEY = "toolmitra:favourites";
const RECENT_KEY = "toolmitra:recent";
const EVENT = "toolmitra:user-tools";
const MAX_RECENT = 8;

function read(key: string): string[] {
  try {
    const raw = window.localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

function write(key: string, value: string[]) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // storage full or blocked (private mode) — features simply stay off
  }
  window.dispatchEvent(new Event(EVENT));
}

export function recordToolVisit(slug: string) {
  write(RECENT_KEY, [slug, ...read(RECENT_KEY).filter((s) => s !== slug)].slice(0, MAX_RECENT));
}

export function toggleFavourite(slug: string) {
  const list = read(FAV_KEY);
  write(FAV_KEY, list.includes(slug) ? list.filter((s) => s !== slug) : [slug, ...list]);
}

/** Live view of both lists; empty on the server and on first render (no hydration mismatch). */
export function useUserTools() {
  const [state, setState] = useState<{ favourites: string[]; recent: string[] }>({ favourites: [], recent: [] });

  const refresh = useCallback(() => setState({ favourites: read(FAV_KEY), recent: read(RECENT_KEY) }), []);

  useEffect(() => {
    refresh();
    const onStorage = (e: StorageEvent) => {
      if (e.key === FAV_KEY || e.key === RECENT_KEY) refresh();
    };
    window.addEventListener(EVENT, refresh);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(EVENT, refresh);
      window.removeEventListener("storage", onStorage);
    };
  }, [refresh]);

  return state;
}
