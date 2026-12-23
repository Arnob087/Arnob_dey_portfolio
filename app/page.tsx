import { getPortfolioData } from "@/lib/data";
import { getSiteUrl } from "@/lib/seo";
import HomeComponent from "@/components/HomeComponent";

// Static Generation — rebuilds when revalidated via /api/revalidate
export const revalidate = false;

export default async function HomePage() {
  const data = await getPortfolioData();
  const siteUrl = getSiteUrl();

  const profilePageJsonLd = {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    "@id": `${siteUrl}/#profilepage`,
    url: siteUrl,
    name: `${data.name} — Official Portfolio`,
    mainEntity: { "@id": `${siteUrl}/#person` },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(profilePageJsonLd) }}
      />
      <HomeComponent data={data} />
    </>
  );
}
