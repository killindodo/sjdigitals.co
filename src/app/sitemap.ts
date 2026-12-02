import type { MetadataRoute } from "next";
import { BRAND_CONFIG } from "@/data/brand";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || BRAND_CONFIG.domain).replace(/\/+$/, "");
const LAST_MODIFIED_ISO = "2026-12-02";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: SITE_URL,
      lastModified: LAST_MODIFIED_ISO,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${SITE_URL}/privacy-policy`,
      lastModified: LAST_MODIFIED_ISO,
      changeFrequency: "yearly",
      priority: 0.4,
    },
    {
      url: `${SITE_URL}/terms`,
      lastModified: LAST_MODIFIED_ISO,
      changeFrequency: "yearly",
      priority: 0.4,
    },
  ];
}
