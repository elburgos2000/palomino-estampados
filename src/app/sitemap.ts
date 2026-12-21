import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = "https://palominostudio.co";
  const lastModified = new Date("2026-12-21T00:00:00.000Z");
  return [
    {
      url: `${base}/`,
      lastModified,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${base}/estudio`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.9,
    },
  ];
}
