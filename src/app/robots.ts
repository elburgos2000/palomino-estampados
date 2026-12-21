import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/estudio"],
        disallow: ["/api/", "/estudio?*draft="],
      },
    ],
    sitemap: "https://palominostudio.co/sitemap.xml",
  };
}
