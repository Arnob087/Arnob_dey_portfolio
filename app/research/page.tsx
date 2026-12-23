import type { Metadata } from "next";
import { getPortfolioData } from "@/lib/data";
import { getSiteUrl, stripHtmlToText, buildBreadcrumbJsonLd } from "@/lib/seo";
import ResearchPage from "@/components/ResearchPage";

export const revalidate = false;

export async function generateMetadata(): Promise<Metadata> {
  const data = await getPortfolioData();
  const siteUrl = getSiteUrl();
  const name = data.name || "Arnob Dey";
  const description = `Research interests, publications, preprints, thesis, and ongoing academic works by ${name}.`;

  return {
    title: "Research & Publications",
    description,
    alternates: { canonical: "/research" },
    openGraph: {
      title: `Research & Publications | ${name}`,
      description,
      url: `${siteUrl}/research`,
      type: "website",
      images: [{ url: `${siteUrl}/opengraph-image`, width: 1200, height: 630, alt: `${name} Research` }],
    },
    twitter: {
      card: "summary_large_image",
      title: `Research & Publications | ${name}`,
      description,
      images: [`${siteUrl}/twitter-image`],
    },
  };
}

export default async function ResearchRoute() {
  const data = await getPortfolioData();
  const siteUrl = getSiteUrl();

  const breadcrumb = buildBreadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "Research", path: "/research" },
  ]);

  const scholarlyList = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: `Research & Publications by ${data.name}`,
    url: `${siteUrl}/research`,
    mainEntity: {
      "@type": "ItemList",
      itemListElement: (data.researchPapers || []).map((paper, idx) => ({
        "@type": "ListItem",
        position: idx + 1,
        item: {
          "@type": "ScholarlyArticle",
          headline: paper.title,
          abstract: stripHtmlToText(paper.abstract, 300),
          author: paper.authors || data.name,
          datePublished: paper.year || undefined,
          isPartOf: paper.venue || undefined,
          identifier: paper.doi || undefined,
          url: paper.paperUrl || `${siteUrl}/research`,
        },
      })),
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(scholarlyList) }}
      />
      <ResearchPage data={data} />
    </>
  );
}
