import type { MetadataRoute } from "next";
import { buildAbsoluteUrl } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/admin",
          "/admin/",
          "/checkout",
          "/account",
          "/api",
          "/api/",
          "/track-order",
        ],
      },
    ],
    sitemap: buildAbsoluteUrl("/sitemap.xml"),
  };
}
