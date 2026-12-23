import { getDb, COLLECTION_NAME, DOC_ID } from "./mongodb";
import { INITIAL_DATA, DEFAULT_HIGHLIGHTS } from "./constants";
import { PortfolioData } from "@/types";

export async function getPortfolioData(): Promise<PortfolioData> {
  try {
    const db = await getDb();
    const collection = db.collection(COLLECTION_NAME);
    const document = await collection.findOne(
      { doc_id: DOC_ID },
      { projection: { _id: 0, doc_id: 0, updatedAt: 0 } }
    );

    if (document) {
      const parsed = JSON.parse(JSON.stringify(document));

      return {
        name: parsed.name || INITIAL_DATA.name,
        tagline: parsed.tagline || INITIAL_DATA.tagline,
        heroSubtitle: parsed.heroSubtitle || INITIAL_DATA.heroSubtitle,
        about: parsed.about || INITIAL_DATA.about,
        email: parsed.email || INITIAL_DATA.email,
        location: parsed.location ?? INITIAL_DATA.location,
        availableForWork:
          typeof parsed.availableForWork === "boolean"
            ? parsed.availableForWork
            : true,
        availabilityText:
          parsed.availabilityText || INITIAL_DATA.availabilityText,
        replyTime: parsed.replyTime || INITIAL_DATA.replyTime,
        footerBio: parsed.footerBio || INITIAL_DATA.footerBio,
        profileImageUrl: parsed.profileImageUrl || "",
        resumeUrl: parsed.resumeUrl || "",
        resumeFilename: parsed.resumeFilename || "",
        highlights:
          Array.isArray(parsed.highlights) && parsed.highlights.length > 0
            ? parsed.highlights
            : DEFAULT_HIGHLIGHTS,
        socials: {
          github: parsed.socials?.github || "",
          linkedin: parsed.socials?.linkedin || "",
          instagram: parsed.socials?.instagram || "",
          facebook: parsed.socials?.facebook || "",
        },
        projects: Array.isArray(parsed.projects)
          ? parsed.projects.map((p: Record<string, unknown>) => ({
              ...p,
              repoUrl: typeof p.repoUrl === "string" ? p.repoUrl : "",
              techStack: Array.isArray(p.techStack) ? p.techStack : [],
            }))
          : [],
        blogs: Array.isArray(parsed.blogs) ? parsed.blogs : [],
        experiences: Array.isArray(parsed.experiences) ? parsed.experiences : [],
        skills: Array.isArray(parsed.skills)
          ? parsed.skills.map((s: Record<string, unknown>) => ({
              ...s,
              category: typeof s.category === "string" ? s.category : "",
            }))
          : [],
        education: Array.isArray(parsed.education)
          ? parsed.education.map((e: Record<string, unknown>) => ({
              ...e,
              gpa: typeof e.gpa === "string" ? e.gpa : "",
            }))
          : [],
        certifications: Array.isArray(parsed.certifications)
          ? parsed.certifications
          : [],
        researchInterests: Array.isArray(parsed.researchInterests)
          ? parsed.researchInterests.map((ri: Record<string, unknown>) => ({
              ...ri,
              tags: Array.isArray(ri.tags) ? ri.tags : [],
            }))
          : [],
        researchPapers: Array.isArray(parsed.researchPapers)
          ? parsed.researchPapers.map((rp: Record<string, unknown>) => ({
              ...rp,
              tags: Array.isArray(rp.tags) ? rp.tags : [],
              paperUrl: typeof rp.paperUrl === "string" ? rp.paperUrl : "",
              codeUrl: typeof rp.codeUrl === "string" ? rp.codeUrl : "",
              doi: typeof rp.doi === "string" ? rp.doi : "",
              imageUrl: typeof rp.imageUrl === "string" ? rp.imageUrl : "",
              featured: Boolean(rp.featured),
            }))
          : [],
        contactDetails:
          Array.isArray(parsed.contactDetails) &&
          parsed.contactDetails.length > 0
            ? parsed.contactDetails
            : INITIAL_DATA.contactDetails,
      };
    }

    return INITIAL_DATA;
  } catch (error) {
    console.error("Error fetching portfolio data:", error);
    return INITIAL_DATA;
  }
}
