import type { Metadata, Viewport } from "next";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#09090b" },
    { media: "(prefers-color-scheme: light)", color: "#f4f3ef" },
  ],
};
import { Inter, Space_Grotesk, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ScrollToTop from "@/components/ScrollToTop";
import Chatbot from "@/components/Chatbot";
import ScrollProgress from "@/components/ScrollProgress";
import CommandPalette from "@/components/CommandPalette";
import AmbientCanvas from "@/components/AmbientCanvas";
import CustomCursor from "@/components/CustomCursor";
import AnalyticsTracker from "@/components/AnalyticsTracker";
import { ThemeProvider } from "@/components/ThemeProvider";
import { getPortfolioData } from "@/lib/data";
import {
  getSiteUrl,
  stripHtmlToText,
  buildSeoKeywords,
  buildGlobalJsonLd,
  getFaviconVersion,
} from "@/lib/seo";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const spaceGrotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-space-grotesk" });
const jetbrainsMono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains-mono" });

export async function generateMetadata(): Promise<Metadata> {
  const data = await getPortfolioData();
  const siteUrl = getSiteUrl();
  const name = data.name || "Arnob Dey";
  const isArnob = name.toLowerCase().includes("arnob");
  const defaultTitle = isArnob
    ? `${name} (অর্ণব দে) — ${data.tagline} | Official Portfolio`
    : `${name} — ${data.tagline} | Official Portfolio`;
  const description =
    stripHtmlToText(data.heroSubtitle || data.about, 155) ||
    `${name} — ${data.tagline}. Explore projects, research publications, technical blogs, and experience.`;

  const verification: Metadata["verification"] = {};
  if (process.env.GOOGLE_SITE_VERIFICATION) {
    verification.google = process.env.GOOGLE_SITE_VERIFICATION;
  }
  if (process.env.BING_SITE_VERIFICATION) {
    verification.other = { "msvalidate.01": process.env.BING_SITE_VERIFICATION };
  }

  const iconVer = getFaviconVersion(data.profileImageUrl);

  return {
    title: {
      default: defaultTitle,
      template: `%s | ${name}`,
    },
    description,
    applicationName: `${name} Portfolio`,
    icons: {
      icon: [
        { url: `/api/favicon?size=48&v=${iconVer}`, sizes: "48x48", type: "image/png" },
        { url: `/api/favicon?size=192&v=${iconVer}`, sizes: "192x192", type: "image/png" },
      ],
      shortcut: `/api/favicon?size=48&v=${iconVer}`,
      apple: [
        { url: `/api/favicon?size=180&v=${iconVer}`, sizes: "180x180", type: "image/png" },
      ],
    },
    keywords: buildSeoKeywords(data),
    authors: [{ name, url: siteUrl }],
    creator: name,
    publisher: name,
    category: "technology",
    metadataBase: new URL(siteUrl),
    alternates: {
      canonical: "/",
    },
    openGraph: {
      title: defaultTitle,
      description,
      url: siteUrl,
      siteName: `${name} — Official Portfolio`,
      locale: "en_US",
      alternateLocale: ["bn_BD"],
      type: "profile",
      firstName: name.split(/\s+/)[0],
      lastName: name.split(/\s+/).slice(1).join(" ") || undefined,
      images: [
        {
          url: `${siteUrl}/opengraph-image`,
          width: 1200,
          height: 630,
          alt: `${name} — ${data.tagline}`,
        },
        ...(data.profileImageUrl
          ? [{ url: data.profileImageUrl, width: 1000, height: 1000, alt: name }]
          : []),
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: defaultTitle,
      description,
      creator: "@arnob",
      images: [`${siteUrl}/twitter-image`],
    },
    verification: Object.keys(verification).length > 0 ? verification : undefined,
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-video-preview": -1,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    },
  };
}

const themeInitScript = `
(function() {
  try {
    var saved = localStorage.getItem('portfolio-theme-v2');
    var theme = (saved === 'light' || saved === 'dark') ? saved : 'light';
    document.documentElement.setAttribute('data-theme', theme);
    var accent = localStorage.getItem('portfolio-accent-v2');
    var valid = ['lime','indigo','cyan','emerald','coral'];
    document.documentElement.setAttribute('data-accent', valid.indexOf(accent) !== -1 ? accent : 'cyan');
    var bg = localStorage.getItem('portfolio-bg-v2');
    var resolvedBg = (bg === 'tinted' || bg === 'white') ? bg : (theme === 'light' ? 'white' : 'tinted');
    document.documentElement.setAttribute('data-bg', (resolvedBg === 'white' && theme === 'light') ? 'white' : 'tinted');
  } catch (e) {
    document.documentElement.setAttribute('data-theme', 'light');
    document.documentElement.setAttribute('data-accent', 'cyan');
    document.documentElement.setAttribute('data-bg', 'white');
  }
})();
`;

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const data = await getPortfolioData();
  const globalJsonLd = buildGlobalJsonLd(data);

  return (
    <html
      lang="en"
      data-theme="light"
      data-accent="cyan"
      data-bg="white"
      suppressHydrationWarning
      className={`${inter.variable} ${spaceGrotesk.variable} ${jetbrainsMono.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(globalJsonLd) }}
        />
      </head>
      <body className="font-sans antialiased bg-[var(--bg-canvas)] text-[var(--text-primary)]">
        <ThemeProvider>
          <div className="relative min-h-screen flex flex-col overflow-x-clip">
            <div className="fixed inset-0 -z-10 pointer-events-none bg-noise" aria-hidden="true" />
            <AmbientCanvas />
            <CustomCursor />
            <AnalyticsTracker />
            <ScrollProgress />
            <CommandPalette data={data} />
            <Navbar
              name={data.name}
              profileImageUrl={data.profileImageUrl}
              socials={data.socials}
              availableForWork={data.availableForWork}
              availabilityText={data.availabilityText}
            />
            <main className="flex-1">{children}</main>
            <Footer
              name={data.name}
              email={data.email}
              location={data.location}
              footerBio={data.footerBio}
              socials={data.socials}
            />
            <ScrollToTop />
            <Chatbot ownerName={data.name} />
          </div>
        </ThemeProvider>
      </body>
    </html>
  );
}
