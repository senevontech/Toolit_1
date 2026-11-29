import type { MetadataRoute } from "next";

import { defaultDescription, siteName } from "@/lib/seo";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${siteName} — Free Online Tools`,
    short_name: siteName,
    description: defaultDescription,
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#020202",
    theme_color: "#020202",
    categories: ["productivity", "utilities"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Compress PDF", url: "/tools/pdf-compressor/" },
      { name: "Merge PDF", url: "/tools/merge-pdf/" },
      { name: "Compress Image", url: "/tools/image-compressor/" },
      { name: "All Tools", url: "/tools/" },
    ],
  };
}
