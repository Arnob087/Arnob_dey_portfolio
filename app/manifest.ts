import type { MetadataRoute } from "next";
import { getPortfolioData } from "@/lib/data";
import { getFaviconVersion } from "@/lib/seo";

export const dynamic = "force-dynamic";

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const data = await getPortfolioData();
  const name = data.name || "Arnob Dey";
  const iconVer = getFaviconVersion(data.profileImageUrl);

  return {
    name: `${name} — Official Portfolio`,
    short_name: name,
    description: `${name} — ${data.tagline || "Full-Stack Developer & Researcher"}`,
    start_url: "/",
    display: "standalone",
    background_color: "#09090b",
    theme_color: "#09090b",
    icons: [
      {
        src: `/api/favicon?size=192&v=${iconVer}`,
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: `/api/favicon?size=512&v=${iconVer}`,
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
