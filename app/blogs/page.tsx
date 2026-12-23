import type { Metadata } from "next";
import { getPortfolioData } from "@/lib/data";
import { getSiteUrl, stripHtmlToText, buildBreadcrumbJsonLd } from "@/lib/seo";
import BlogsPage from "@/components/BlogsPage";

export const revalidate = false;

export async function generateMetadata(): Promise<Metadata> {
  const data = await getPortfolioData();
  const siteUrl = getSiteUrl();
  const name = data.name || "Arnob Dey";
  const description = `Read technical articles, engineering essays, and software development notes written by ${name}.`;

  return {
    title: "Blogs & Technical Writings",
    description,
    alternates: { canonical: "/blogs" },
    openGraph: {
      title: `Blogs & Technical Writings | ${name}`,
      description,
      url: `${siteUrl}/blogs`,
      type: "website",
      images: [{ url: `${siteUrl}/opengraph-image`, width: 1200, height: 630, alt: `${name} Blogs` }],
    },
    twitter: {
      card: "summary_large_image",
      title: `Blogs & Technical Writings | ${name}`,
      description,
      images: [`${siteUrl}/twitter-image`],
    },
  };
}

export default async function BlogsRoute() {
  const data = await getPortfolioData();
  const siteUrl = getSiteUrl();

  const breadcrumb = buildBreadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "Blogs", path: "/blogs" },
  ]);

  const blogSchema = {
    "@context": "https://schema.org",
    "@type": "Blog",
    name: `${data.name}'s Technical Blog`,
    url: `${siteUrl}/blogs`,
    author: { "@id": `${siteUrl}/#person` },
    blogPost: (data.blogs || []).map((b) => ({
      "@type": "BlogPosting",
      headline: b.title,
      description: stripHtmlToText(b.excerpt, 240),
      datePublished: b.date || undefined,
      image: b.imageUrl || undefined,
      url: b.link || `${siteUrl}/blogs`,
      author: { "@id": `${siteUrl}/#person` },
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(blogSchema) }}
      />
      <BlogsPage data={data} />
    </>
  );
}
