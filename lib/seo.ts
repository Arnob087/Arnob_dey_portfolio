import { PortfolioData } from "@/types";

/**
 * Resolve the canonical production site URL safely.
 * Prevents localhost URLs from ever leaking into production canonicals/sitemaps.
 */
export function getSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit && !explicit.includes("localhost")) {
    return explicit.replace(/\/+$/, "");
  }
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL.replace(/\/+$/, "")}`;
  }
  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL.replace(/\/+$/, "")}`;
  }
  if (process.env.NODE_ENV === "production") {
    return "https://www.arnobdey.me";
  }
  return (explicit || "http://localhost:3000").replace(/\/+$/, "");
}

export function stripHtmlToText(html?: string, maxLen = 160): string {
  const clean = String(html || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 1).trim()}…`;
}

/**
 * Short deterministic cache-busting token derived from the current profile image URL.
 * When the owner uploads a new profile picture in Admin, the favicon URL changes
 * immediately so browsers and Googlebot fetch the updated icon instead of stale cache.
 */
export function getFaviconVersion(profileImageUrl?: string): string {
  const input = (profileImageUrl || "default").trim();
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}

/**
 * Generate rich bilingual (English + Bengali) keywords tailored to the owner's
 * real name, skills, research domains, projects, and location.
 */
export function buildSeoKeywords(data: PortfolioData): string[] {
  const name = data.name || "Arnob Dey";
  const firstName = name.split(/\s+/)[0] || "Arnob";
  const isArnob = name.toLowerCase().includes("arnob");

  const base = [
    name,
    firstName,
    `${name} Portfolio`,
    `${name} Developer`,
    `${name} Software Engineer`,
    `${name} Projects`,
    `${name} Research`,
    `${name} Blogs`,
    `${name} ${data.location || "Bangladesh"}`,
    data.tagline,
    "Full Stack Developer",
    "Software Engineer",
    "AI Researcher",
    "Next.js Developer",
    "Bangladesh Software Engineer",
  ];

  const bengali = isArnob
    ? [
        "অর্ণব দে",
        "অর্নব দে",
        "অর্ণব",
        "অর্নব",
        "অর্ণব দে পোর্টফোলিও",
        "অর্নব দে পোর্টফোলিও",
        "অর্ণব দে ডেভেলপার",
        "অর্ণব দে সফটওয়্যার ইঞ্জিনিয়ার",
        "Arnob Dey Official",
        "Arnob Dey BD",
        "Arnob Dey AIUB",
        "Arnob Dey Dhaka",
        "Arnob Dey Bangladesh",
        "Arnob Dey Software Developer",
      ]
    : [];

  const dynamicSkills = (data.skills || []).slice(0, 14).map((s) => s.name);
  const dynamicResearch = (data.researchInterests || [])
    .slice(0, 6)
    .map((r) => r.title);
  const dynamicSchools = (data.education || []).slice(0, 2).map((e) => e.school);
  const dynamicCompanies = (data.experiences || [])
    .slice(0, 4)
    .map((e) => e.company);

  return Array.from(
    new Set(
      [
        ...base,
        ...bengali,
        ...dynamicSkills,
        ...dynamicResearch,
        ...dynamicSchools,
        ...dynamicCompanies,
      ]
        .map((k) => (k || "").trim())
        .filter(Boolean)
    )
  );
}

/**
 * Master Schema.org @graph (Person + WebSite) for Google Knowledge Graph & Rich Results.
 */
export function buildGlobalJsonLd(data: PortfolioData) {
  const siteUrl = getSiteUrl();
  const name = data.name || "Arnob Dey";
  const isArnob = name.toLowerCase().includes("arnob");
  const sameAs = Object.values(data.socials || {}).filter(Boolean);

  const knowsAbout = Array.from(
    new Set([
      ...(data.skills || []).map((s) => s.name),
      ...(data.researchInterests || []).map((r) => r.title),
      "Full-Stack Web Development",
      "Software Engineering",
      "Artificial Intelligence",
    ])
  ).filter(Boolean);

  const person: Record<string, unknown> = {
    "@type": "Person",
    "@id": `${siteUrl}/#person`,
    name,
    alternateName: isArnob
      ? ["Arnob", "অর্ণব দে", "অর্নব দে", "অর্ণব", "অর্নব", "Arnob Dey Portfolio"]
      : [name.split(" ")[0]],
    url: siteUrl,
    image: data.profileImageUrl || `${siteUrl}/opengraph-image`,
    jobTitle: data.tagline || "Software Developer & Full-Stack Engineer",
    description:
      stripHtmlToText(data.about, 260) ||
      `${name} — ${data.tagline || "Software Developer & Full-Stack Engineer"}`,
    email: data.email ? `mailto:${data.email}` : undefined,
    knowsAbout,
    sameAs,
  };

  if (data.location) {
    person.homeLocation = {
      "@type": "Place",
      name: data.location,
    };
    person.address = {
      "@type": "PostalAddress",
      addressLocality: "Dhaka",
      addressCountry: "BD",
    };
  }

  if (data.certifications?.length) {
    person.award = data.certifications.slice(0, 5).map((c) => c.title);
  }

  if (data.education?.length) {
    person.alumniOf = data.education.map((edu) => ({
      "@type": "CollegeOrUniversity",
      name: edu.school,
    }));
  }

  if (data.experiences?.length && data.experiences[0].company) {
    person.worksFor = {
      "@type": "Organization",
      name: data.experiences[0].company,
    };
  }

  return {
    "@context": "https://schema.org",
    "@graph": [
      person,
      {
        "@type": "WebSite",
        "@id": `${siteUrl}/#website`,
        url: siteUrl,
        name: `${name} — Official Portfolio`,
        alternateName: isArnob ? ["Arnob Dey", "অর্ণব দে", "অর্নব দে"] : [name],
        description: stripHtmlToText(data.heroSubtitle || data.about, 160),
        publisher: { "@id": `${siteUrl}/#person` },
        inLanguage: ["en", "bn"],
      },
    ],
  };
}

export function buildBreadcrumbJsonLd(
  items: Array<{ name: string; path: string }>
) {
  const siteUrl = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: `${siteUrl}${item.path}`,
    })),
  };
}
