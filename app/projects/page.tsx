import type { Metadata } from "next";
import { getPortfolioData } from "@/lib/data";
import { getSiteUrl, stripHtmlToText, buildBreadcrumbJsonLd } from "@/lib/seo";
import ProjectsBlogs from "@/components/ProjectBlogs";

export const revalidate = false;

export async function generateMetadata(): Promise<Metadata> {
  const data = await getPortfolioData();
  const siteUrl = getSiteUrl();
  const name = data.name || "Arnob Dey";
  const description = `Explore web, mobile, and AI software engineering projects, video demos, and verified certifications by ${name}.`;

  return {
    title: "Projects & Certifications",
    description,
    alternates: { canonical: "/projects" },
    openGraph: {
      title: `Projects & Certifications | ${name}`,
      description,
      url: `${siteUrl}/projects`,
      type: "website",
      images: [{ url: `${siteUrl}/opengraph-image`, width: 1200, height: 630, alt: `${name} Projects` }],
    },
    twitter: {
      card: "summary_large_image",
      title: `Projects & Certifications | ${name}`,
      description,
      images: [`${siteUrl}/twitter-image`],
    },
  };
}

export default async function ProjectsPage() {
  const data = await getPortfolioData();
  const siteUrl = getSiteUrl();

  const breadcrumb = buildBreadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "Projects", path: "/projects" },
  ]);

  const itemList = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: `Projects by ${data.name}`,
    url: `${siteUrl}/projects`,
    mainEntity: {
      "@type": "ItemList",
      itemListElement: (data.projects || []).map((p, idx) => ({
        "@type": "ListItem",
        position: idx + 1,
        item: {
          "@type": "CreativeWork",
          name: p.title,
          description: stripHtmlToText(p.description, 200),
          url: p.link || `${siteUrl}/projects`,
          image: p.imageUrl || undefined,
          author: { "@id": `${siteUrl}/#person` },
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
        dangerouslySetInnerHTML={{ __html: JSON.stringify(itemList) }}
      />
      <ProjectsBlogs data={data} />
    </>
  );
}
