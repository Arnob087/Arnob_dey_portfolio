/**
 * MongoDB Portfolio Seed Script for Arnob Dey (অর্ণব দে)
 * ------------------------------------------------------------
 * Run via: npm run seed   (or: node scripts/seed-portfolio.mjs)
 *
 * 100% factual, CV-verified, SEO-optimized portfolio dataset for
 * Arnob Dey — Software Developer & Full-Stack Engineer (AIUB CSE,
 * OikkoAi, Bright Future Soft, E-Group BD).
 *
 * Upserts `doc_id: "main_portfolio_content"` into MongoDB.
 * All future updates can be made directly from `/admin`.
 */

import fs from "node:fs";
import path from "node:path";
import { MongoClient } from "mongodb";

function loadEnvFile(filename) {
  const envPath = path.resolve(process.cwd(), filename);
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (match && !process.env[match[1]]) {
      process.env[match[1]] = match[2].replace(/^['"]|['"]$/g, "");
    }
  }
}

loadEnvFile(".env.local");
loadEnvFile(".env");

const MONGODB_URI = process.env.MONGODB_URI;
const DATABASE_NAME = process.env.MONGODB_DATABASE || "portfolio_db";
const COLLECTION_NAME = process.env.MONGODB_COLLECTION || "portfolio";
const DOC_ID = "main_portfolio_content";

if (!MONGODB_URI) {
  console.error("❌ MONGODB_URI is not set in .env or .env.local");
  process.exit(1);
}

const PORTFOLIO_SEED_DATA = {
  doc_id: DOC_ID,
  name: "Arnob Dey",
  tagline: "Software Developer & Full-Stack Engineer",
  heroSubtitle:
    "<p><strong>Arnob Dey (অর্ণব দে)</strong> — Computer Science graduate from <strong>AIUB (CGPA 3.87, 6× Dean's List)</strong> and Backend-Focused Full-Stack Software Developer building scalable RESTful APIs, SaaS platforms, and ML systems with <strong>Node.js, Express.js, ASP.NET Web API, Spring Boot, Next.js &amp; MongoDB</strong>.</p>",
  about:
    "<p>I am <strong>Arnob Dey (অর্ণব দে)</strong>, a Software Developer and Backend-Focused Full-Stack Engineer based in <strong>Bashundhara R/A, Dhaka, Bangladesh</strong>. I earned my <strong>B.Sc. in Computer Science and Engineering (CSE)</strong> from <strong>American International University-Bangladesh (AIUB)</strong> with a <strong>3.87 CGPA</strong>, receiving the <strong>Dean's List Award 6 times</strong> along with a <strong>60% academic scholarship</strong>.</p><p>With nearly <strong>2 years of hands-on software development experience</strong> across <strong>OikkoAi</strong>, <strong>Bright Future Soft</strong>, and <strong>E-Group BD</strong>, I specialize in full-stack engineering, RESTful API architecture, payment gateway integrations (including bKash), and machine learning using <strong>ASP.NET Web API, .NET, Next.js, Node.js, Express.js, NestJS, Spring Boot, MongoDB, Python, Java, and C#</strong>.</p><p>Alongside production engineering, I have a strong foundation in data structures, algorithms, problem-solving, and <strong>Computational Geometry &amp; Algorithms</strong>, and actively participate in IEEE technical events and university case competitions.</p>",
  email: "deyarnob087@gmail.com",
  location: "Road 6, F Block, Bashundhara R/A, Dhaka, Bangladesh",
  availableForWork: true,
  availabilityText: "Full-Stack Engineer at OikkoAi · Open to Select Collaborations",
  replyTime: "Typical reply: < 24 hours",
  footerBio:
    "Arnob Dey (অর্ণব দে) — Software Developer & Full-Stack Engineer from Dhaka, Bangladesh (AIUB CSE, CGPA 3.87). Building reliable APIs, SaaS products, and ML solutions.",
  profileImageUrl:
    "https://res.cloudinary.com/dn2pu1io8/image/upload/v1797973648/Last_updated_version.jpg",
  resumeUrl:
    "https://res.cloudinary.com/dn2pu1io8/image/upload/fl_attachment:Arnob_Dey/v1773526571/Arnob_Dey.pdf",
  resumeFilename: "Arnob_Dey",
  highlights: [
    {
      id: "hl-1",
      title: "Backend & SaaS Systems",
      subtitle: "Node.js, Express, ASP.NET Web API & Spring Boot",
    },
    {
      id: "hl-2",
      title: "CGPA 3.87 · 6× Dean's List",
      subtitle: "AIUB CSE Graduate · 60% Merit Scholarship",
    },
    {
      id: "hl-3",
      title: "Full-Stack & Applied ML",
      subtitle: "Next.js, MongoDB, Payment Gateways & U-Net",
    },
  ],
  socials: {
    github: "https://github.com/Arnob087",
    linkedin: "https://www.linkedin.com/in/arnobdey087/",
    instagram: "",
    facebook: "https://www.facebook.com/arnob.dey.joy/",
  },
  contactDetails: [
    {
      id: "cd-1",
      icon: "mail",
      label: "Email",
      value: "deyarnob087@gmail.com",
    },
    {
      id: "cd-2",
      icon: "phone",
      label: "Phone",
      value: "+880 1736-743087",
    },
    {
      id: "cd-3",
      icon: "map-pin",
      label: "Location",
      value: "Road 6, F Block, Bashundhara R/A, Dhaka",
    },
    {
      id: "cd-4",
      icon: "globe",
      label: "Website",
      value: "www.arnobdey.me",
    },
  ],
  education: [
    {
      id: "edu-aiub-cse",
      degree: "Bachelor of Science: Computer Science and Engineering (CSE)",
      school: "American International University-Bangladesh (AIUB)",
      year: "2022 – 2026",
      gpa: "CGPA 3.87 / 4.00",
      achievements: [
        "CGPA: 3.87 / 4.00",
        "Six times Dean's List Award",
        "60% Academic Merit Scholarship Holder",
        "Coursework: Data Structures, Algorithms, OS, DBMS, Advanced .NET, HCI & Advanced Web Technology",
      ],
    },
  ],
  experiences: [
    {
      id: "exp-oikkoai",
      role: "Full-Stack Engineer (Backend-Focused)",
      company: "OIKKOAI",
      duration: "June, 2026 – Present",
      description:
        "<ul><li>Manage end-to-end backend development and maintenance of the company's official website.</li><li>Develop scalable RESTful APIs and backend services using <strong>Node.js, Express.js, Spring Boot, and MongoDB with Mongoose</strong>.</li></ul>",
    },
    {
      id: "exp-bright-future-soft",
      role: "Junior Software Engineer [Backend – JavaScript]",
      company: "BRIGHT FUTURE SOFT",
      duration: "Aug, 2025 – July, 2026",
      description:
        "<ul><li>Developed backend features and RESTful APIs for <strong>EduManager</strong>, a production school management SaaS, using <strong>Node.js, Express.js, and MongoDB</strong>.</li><li>Integrated the <strong>bKash Payment Gateway</strong> (payment execution, verification, and error handling) and optimized database queries, API functionality, and backend maintainability.</li></ul>",
    },
    {
      id: "exp-egroup-bd",
      role: "Software Development Intern [.NET]",
      company: "E-GROUP BD",
      duration: "May, 2025 – July, 2025",
      description:
        "<ul><li>Promoted from Software Development Intern to Junior Software Engineer after three months.</li><li>Developed an internal <strong>Task Management Application</strong> using <strong>ASP.NET Web API and Next.js</strong>, featuring task assignment, progress tracking, notifications, and daily/monthly/yearly performance reports.</li><li>Contributed to the company's official website and paperless workflow automation.</li></ul>",
    },
  ],
  skills: [
    { id: "sk-nodejs", name: "Node.js", icon: "bg-emerald-600", category: "Backend", docUrl: "https://nodejs.org/" },
    { id: "sk-express", name: "Express.js", icon: "bg-neutral-700", category: "Backend", docUrl: "https://expressjs.com/" },
    { id: "sk-aspnet", name: "ASP.NET Web API", icon: "bg-purple-600", category: "Backend", docUrl: "https://learn.microsoft.com/aspnet/core/web-api/" },
    { id: "sk-dotnet", name: ".NET", icon: "bg-indigo-600", category: "Backend", docUrl: "https://dotnet.microsoft.com/" },
    { id: "sk-springboot", name: "Spring Boot", icon: "bg-green-600", category: "Backend", docUrl: "https://spring.io/projects/spring-boot" },
    { id: "sk-nestjs", name: "NestJS", icon: "bg-rose-600", category: "Backend", docUrl: "https://nestjs.com/" },
    { id: "sk-rest", name: "RESTful APIs", icon: "bg-violet-600", category: "Backend", docUrl: "https://restfulapi.net/" },
    { id: "sk-nextjs", name: "Next.js", icon: "bg-zinc-800", category: "Frontend", docUrl: "https://nextjs.org/" },
    { id: "sk-html", name: "HTML5", icon: "bg-orange-600", category: "Frontend", docUrl: "https://developer.mozilla.org/en-US/docs/Web/HTML" },
    { id: "sk-css", name: "CSS3 & Tailwind", icon: "bg-cyan-500", category: "Frontend", docUrl: "https://tailwindcss.com/" },
    { id: "sk-js", name: "JavaScript", icon: "bg-amber-500", category: "Languages", docUrl: "https://developer.mozilla.org/en-US/docs/Web/JavaScript" },
    { id: "sk-csharp", name: "C#", icon: "bg-purple-700", category: "Languages", docUrl: "https://learn.microsoft.com/dotnet/csharp/" },
    { id: "sk-java", name: "Java", icon: "bg-red-600", category: "Languages", docUrl: "https://dev.java/" },
    { id: "sk-python", name: "Python", icon: "bg-yellow-600", category: "Languages", docUrl: "https://www.python.org/" },
    { id: "sk-php", name: "PHP", icon: "bg-indigo-500", category: "Languages", docUrl: "https://www.php.net/" },
    { id: "sk-mongodb", name: "MongoDB & Mongoose", icon: "bg-emerald-700", category: "Database & AI", docUrl: "https://www.mongodb.com/" },
    { id: "sk-ml", name: "Machine Learning (U-Net)", icon: "bg-fuchsia-600", category: "Database & AI", docUrl: "https://pytorch.org/" },
    { id: "sk-dsa", name: "Data Structures & Algorithms", icon: "bg-blue-600", category: "Database & AI", docUrl: "https://cp-algorithms.com/" },
    { id: "sk-git", name: "Git & GitHub", icon: "bg-orange-700", category: "Tools", docUrl: "https://git-scm.com/" },
  ],
  projects: [
    {
      id: "proj-oikkoai-web",
      title: "OikkoAi – Official Website",
      description:
        "<p>Took end-to-end responsibility for backend development and data integration for <strong>OikkoAi's official website</strong> using <strong>Node.js, Express.js, and MongoDB with Mongoose</strong>. Also worked with <strong>Spring Boot</strong> for backend development, contributing to scalable backend services and application integration.</p>",
      imageUrl:
        "https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=1200&q=80",
      link: "https://www.arnobdey.me",
      repoUrl: "https://github.com/Arnob087",
      videoUrl: "",
      techStack: ["Node.js", "Express.js", "Spring Boot", "MongoDB", "Mongoose"],
      category: "web",
      featured: true,
    },
    {
      id: "proj-edumanager-saas",
      title: "EduManager – School Management SaaS",
      description:
        "<p>Developed backend architecture and RESTful APIs for <strong>EduManager</strong>, a production school management SaaS platform built at Bright Future Soft using <strong>Node.js, Express.js, and MongoDB</strong>. Implemented core business logic and database operations, and integrated the <strong>bKash Payment Gateway</strong> including payment execution, verification, and error handling.</p>",
      imageUrl:
        "https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=1200&q=80",
      link: "https://www.arnobdey.me",
      repoUrl: "https://github.com/Arnob087",
      videoUrl: "",
      techStack: ["Node.js", "Express.js", "MongoDB", "RESTful APIs", "bKash Gateway"],
      category: "web",
      featured: true,
    },
    {
      id: "proj-task-management-egroup",
      title: "Task Management Application – E-Group",
      description:
        "<p>Developed an internal <strong>Task Management Application</strong> at E-Group BD using <strong>ASP.NET Web API and Next.js</strong>. Implemented task assignment, employee progress tracking, real-time task updates, daily/monthly/yearly performance reports, notifications, and internal communication features to streamline paperless workflow management.</p>",
      imageUrl:
        "https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1200&q=80",
      link: "https://github.com/Arnob087",
      repoUrl: "https://github.com/Arnob087",
      videoUrl: "",
      techStack: ["ASP.NET Web API", ".NET", "Next.js", "C#", "Workflow Automation"],
      category: "web",
      featured: true,
    },
    {
      id: "proj-lung-segmentation",
      title: "Lung Segmentation Model – U-Net and U-Net++",
      description:
        "<p>Developed a <strong>medical image segmentation model</strong> using <strong>U-Net and U-Net++</strong> deep learning architectures to accurately identify lung regions in medical scans. Focused on deep learning model training, segmentation accuracy, and quantitative performance evaluation.</p>",
      imageUrl:
        "https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=1200&q=80",
      link: "https://github.com/Arnob087",
      repoUrl: "https://github.com/Arnob087",
      videoUrl: "",
      techStack: ["Python", "U-Net", "U-Net++", "Deep Learning", "Medical Imaging"],
      category: "ai",
      featured: true,
    },
    {
      id: "proj-recipe-sharing-api",
      title: "Recipe Sharing API – ASP.NET",
      description:
        "<p>Built a clean <strong>RESTful API using ASP.NET</strong> to create, search, and share recipes. Implemented filtering and user feedback functionality with structured endpoints and efficient data handling to support scalable content discovery and management.</p>",
      imageUrl:
        "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=1200&q=80",
      link: "https://github.com/Arnob087",
      repoUrl: "https://github.com/Arnob087",
      videoUrl: "",
      techStack: ["ASP.NET Web API", "C#", ".NET", "RESTful APIs"],
      category: "web",
      featured: false,
    },
  ],
  blogs: [
    {
      id: "blog-bkash-saas",
      title: "Integrating bKash Payment Gateway in a Node.js & MongoDB SaaS (EduManager Notes)",
      excerpt:
        "<p>While building backend RESTful APIs for <strong>EduManager</strong>, a production school management SaaS at Bright Future Soft, one of the most critical pieces was integrating the <strong>bKash Payment Gateway</strong> reliably.</p><p>In this engineering note, I walk through structuring token management, payment creation, execution, verification callbacks, and idempotent error handling in Node.js, Express.js, and MongoDB so fee payments never fail silently.</p>",
      imageUrl:
        "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=1200&q=80",
      date: "Jul 2026",
      link: "",
    },
    {
      id: "blog-aspnet-nextjs-workflow",
      title: "Building Paperless Task Management with ASP.NET Web API & Next.js",
      excerpt:
        "<p>Combining a strongly-typed <strong>ASP.NET Web API</strong> backend with a fast <strong>Next.js</strong> frontend creates a rock-solid architecture for internal enterprise tools. Drawing from building E-Group BD's internal Task Management Application, I share practical patterns for role-based task assignment, progress notifications, and generating daily, monthly, and yearly performance reports.</p>",
      imageUrl:
        "https://images.unsplash.com/photo-1461749280684-dccba630e2f6?auto=format&fit=crop&w=1200&q=80",
      date: "May 2026",
      link: "",
    },
    {
      id: "blog-unet-lung-segmentation",
      title: "Comparing U-Net vs U-Net++ for Medical Lung Segmentation",
      excerpt:
        "<p>Medical image segmentation demands high boundary precision even when training datasets are limited. While training <strong>U-Net and U-Net++</strong> models for lung region identification, nested skip pathways in U-Net++ noticeably sharpened mask boundaries compared to standard U-Net—at a modest compute tradeoff. Here are my training and evaluation takeaways.</p>",
      imageUrl:
        "https://images.unsplash.com/photo-1509228468518-180dd4864904?auto=format&fit=crop&w=1200&q=80",
      date: "Mar 2026",
      link: "",
    },
  ],
  certifications: [
    {
      id: "cert-deans-award",
      title: "Dean's List Award (6× Recipient)",
      issuer: "American International University-Bangladesh (AIUB)",
      date: "2022 – 2026",
      imageUrl: "",
      link: "",
    },
    {
      id: "cert-merit-scholarship",
      title: "60% Academic Scholarship",
      issuer: "American International University-Bangladesh (AIUB)",
      date: "2022 – 2026",
      imageUrl: "",
      link: "",
    },
    {
      id: "cert-spac-24",
      title: "SPAC-24 Participant",
      issuer: "IEEE NSU Student Branch",
      date: "2024",
      imageUrl: "",
      link: "",
    },
    {
      id: "cert-spave-7",
      title: "SPAVe 7.0 Participant",
      issuer: "IEEE AIUB Student Branch",
      date: "2023",
      imageUrl: "",
      link: "",
    },
    {
      id: "cert-dexterity-2022",
      title: "DEXTERITY 2022 — Intra-AIUB Case Competition",
      issuer: "AIUB Business Club",
      date: "2022",
      imageUrl: "",
      link: "",
    },
  ],
  researchInterests: [
    {
      id: "ri-computational-geometry",
      title: "Computational Geometry & Algorithms",
      description:
        "Designing and analyzing geometric and combinatorial algorithms—studying space, planar subdivisions, enumerating floorplans, safety algorithms, and bar visibility representations through formal proofs and algorithmic rigor.",
      tags: ["Enumerating Floorplans", "Safety Algorithms", "Bar Visibility", "Algorithms"],
    },
    {
      id: "ri-medical-ai",
      title: "Deep Learning & Medical Image Segmentation",
      description:
        "Applying convolutional and nested encoder-decoder architectures such as U-Net and U-Net++ to accurately segment anatomical structures like lungs in medical scans with rigorous accuracy evaluation.",
      tags: ["U-Net", "U-Net++", "Medical Imaging", "Computer Vision"],
    },
  ],
  // Left intentionally empty so zero unverified/placeholder papers are shown;
  // add verified publications or thesis links directly from `/admin`.
  researchPapers: [],
  updatedAt: new Date(),
};

async function seed() {
  const client = new MongoClient(MONGODB_URI, {
    connectTimeoutMS: 10000,
    socketTimeoutMS: 30000,
  });

  try {
    console.log("🔌 Connecting to MongoDB...");
    await client.connect();
    const db = client.db(DATABASE_NAME);
    const collection = db.collection(COLLECTION_NAME);

    const result = await collection.updateOne(
      { doc_id: DOC_ID },
      { $set: PORTFOLIO_SEED_DATA },
      { upsert: true }
    );

    console.log("✅ CV-verified, SEO-optimized portfolio seed complete!");
    console.log(`   Database   : ${DATABASE_NAME}`);
    console.log(`   Collection : ${COLLECTION_NAME}`);
    console.log(`   Document   : ${DOC_ID}`);
    console.log(
      `   Status     : ${result.upsertedId ? "Inserted new document" : "Updated existing document"}`
    );
    console.log("   Summary    :");
    console.log(`     • Name               : ${PORTFOLIO_SEED_DATA.name}`);
    console.log(`     • Experiences        : ${PORTFOLIO_SEED_DATA.experiences.length} (OIKKOAI, Bright Future Soft, E-Group BD)`);
    console.log(`     • Projects           : ${PORTFOLIO_SEED_DATA.projects.length} (all 5 CV projects)`);
    console.log(`     • Skills             : ${PORTFOLIO_SEED_DATA.skills.length}`);
    console.log(`     • Education          : ${PORTFOLIO_SEED_DATA.education.length} (AIUB CSE, CGPA 3.87)`);
    console.log(`     • Certifications     : ${PORTFOLIO_SEED_DATA.certifications.length} (Dean's List, Scholarship, IEEE, DEXTERITY)`);
    console.log(`     • Blogs              : ${PORTFOLIO_SEED_DATA.blogs.length}`);
    console.log(`     • Research Interests : ${PORTFOLIO_SEED_DATA.researchInterests.length}`);
    console.log(`     • Research Papers    : ${PORTFOLIO_SEED_DATA.researchPapers.length}`);
  } finally {
    await client.close();
  }
}

seed().catch((err) => {
  console.error("❌ Failed to seed MongoDB:", err);
  process.exit(1);
});
