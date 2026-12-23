export interface Socials {
  github: string;
  linkedin: string;
  instagram: string;
  facebook: string;
}

export interface HighlightItem {
  id: string;
  title: string;
  subtitle: string;
}

export interface Project {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  link: string;
  repoUrl?: string;
  videoUrl: string;
  techStack?: string[];
  category: "web" | "mobile" | "ai";
  featured: boolean;
}

export interface Blog {
  id: string;
  title: string;
  excerpt: string;
  imageUrl: string;
  date: string;
  link: string;
}

export interface Experience {
  id: string;
  role: string;
  company: string;
  duration: string;
  description: string;
}

export interface Skill {
  id: string;
  name: string;
  icon: string;
  category?: string;
  docUrl: string;
}

export interface Education {
  id: string;
  degree: string;
  school: string;
  year: string;
  gpa?: string;
  achievements: string[];
}

export interface Certification {
  id: string;
  title: string;
  issuer: string;
  date: string;
  imageUrl: string;
  link: string;
}

export interface ResearchInterest {
  id: string;
  title: string;
  description: string;
  tags?: string[];
}

export type ResearchStatus =
  | "Published"
  | "Under Review"
  | "Preprint"
  | "Ongoing"
  | "Thesis";

export interface ResearchPaper {
  id: string;
  title: string;
  authors: string;
  venue: string;
  year: string;
  status: ResearchStatus;
  abstract: string;
  paperUrl?: string;
  codeUrl?: string;
  doi?: string;
  imageUrl?: string;
  tags?: string[];
  featured?: boolean;
}

export interface ContactDetail {
  id: string;
  icon: "mail" | "phone" | "map-pin" | "globe";
  label: string;
  value: string;
}

export interface PortfolioData {
  name: string;
  tagline: string;
  heroSubtitle?: string;
  about: string;
  email: string;
  location?: string;
  availableForWork?: boolean;
  availabilityText?: string;
  replyTime?: string;
  footerBio?: string;
  profileImageUrl: string;
  resumeUrl?: string;
  resumeFilename?: string;
  highlights?: HighlightItem[];
  socials: Socials;
  projects: Project[];
  blogs: Blog[];
  experiences: Experience[];
  skills: Skill[];
  education: Education[];
  certifications: Certification[];
  researchInterests?: ResearchInterest[];
  researchPapers?: ResearchPaper[];
  contactDetails: ContactDetail[];
}
