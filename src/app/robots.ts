import type { MetadataRoute } from "next";
import { BRAND_CONFIG } from "@/data/brand";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || BRAND_CONFIG.domain).replace(/\/+$/, "");

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/privacy-policy", "/terms"],
        disallow: ["/api/", "/admin"],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
