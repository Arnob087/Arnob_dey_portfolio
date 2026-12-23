import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/seo";
import { getPortfolioData } from "@/lib/data";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();
  const data = await getPortfolioData();
  const now = new Date();

  const homeImages = data.profileImageUrl ? [data.profileImageUrl] : [];
  const projectImages = (data.projects || [])
    .map((p) => p.imageUrl)
    .filter(Boolean)
    .slice(0, 15);
  const researchImages = (data.researchPapers || [])
    .map((r) => r.imageUrl)
    .filter((u): u is string => Boolean(u))
    .slice(0, 10);
  const blogImages = (data.blogs || [])
    .map((b) => b.imageUrl)
    .filter(Boolean)
    .slice(0, 10);

  return [
    {
      url: siteUrl,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 1.0,
      images: homeImages,
    },
    {
      url: `${siteUrl}/projects`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.9,
      images: projectImages,
    },
    {
      url: `${siteUrl}/research`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.9,
      images: researchImages,
    },
    {
      url: `${siteUrl}/blogs`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.85,
      images: blogImages,
    },
  ];
}
