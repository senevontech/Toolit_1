import type { MetadataRoute } from "next";

import { siteUrl } from "@/lib/seo";
import { HINDI_TOOLS } from "@/lib/i18n/hi";
import { tools } from "@/lib/tools";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${siteUrl}/`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${siteUrl}/tools/`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.95,
    },
    {
      url: `${siteUrl}/privacy-policy/`,
      lastModified: now,
      changeFrequency: "yearly",
      priority: 0.3,
    },
  ];

  const toolRoutes: MetadataRoute.Sitemap = tools.map((tool) => ({
    url: `${siteUrl}/tools/${tool.slug}/`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  const hindiRoutes: MetadataRoute.Sitemap = [
    { url: `${siteUrl}/hi/`, lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    ...Object.keys(HINDI_TOOLS).map((slug) => ({
      url: `${siteUrl}/hi/tools/${slug}/`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
  ];

  return [...staticRoutes, ...toolRoutes, ...hindiRoutes];
}
