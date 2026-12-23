import type { MetadataRoute } from "next";

const SITE_URL = process.env.SITE_URL ?? "https://aquile.ai";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/create/", "/assets", "/favorites", "/settings"],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
