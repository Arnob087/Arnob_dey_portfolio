import { NextResponse } from "next/server";
import { getPortfolioData } from "@/lib/data";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { sanitizeString } from "@/lib/sanitize";
import { recordAnalyticsEvent } from "@/lib/analytics";

// Cache HF auth/billing cooldown in memory so we don't spam failed requests or terminal logs
let hfCooldownUntil = 0;

/**
 * Smart, zero-cost fallback assistant powered directly by live MongoDB portfolio data.
 * Runs automatically when Hugging Face returns 400/402/404/429/5xx or has no credits/key,
 * ensuring visitors ALWAYS get accurate, helpful answers instead of error messages.
 */
function buildPortfolioReply(message, data) {
  const q = message.toLowerCase();
  const name = data.name || "the portfolio owner";
  const skills = data.skills || [];
  const projects = data.projects || [];
  const experiences = data.experiences || [];
  const education = data.education || [];
  const blogs = data.blogs || [];
  const certs = data.certifications || [];
  const interests = data.researchInterests || [];
  const papers = data.researchPapers || [];

  const strip = (html) =>
    String(html || "")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim();

  // Greetings
  if (/^(hi|hello|hey|assalam|salam|greetings|yo|hola)\b/.test(q)) {
    return `Hi there! I'm ${name}'s portfolio assistant. You can ask me about ${name}'s skills, projects, research, education, experience, blogs, resume, or how to get in touch!`;
  }

  // Skills / Tech stack
  if (/(skill|tech|stack|language|framework|tool|know|use|react|next|python|node|mongo)/.test(q)) {
    if (skills.length === 0) {
      return `${name} works across modern web and software technologies. Check the Tech Stack section for the latest list!`;
    }
    const list = skills.slice(0, 12).map((s) => s.name).join(", ");
    const extra = skills.length > 12 ? ` and ${skills.length - 12} more` : "";
    return `${name}'s core tech stack includes ${list}${extra}. You can explore them in the scrolling Tech Stack section on the homepage!`;
  }

  // Research / Publications / Papers / Thesis
  if (/(research|paper|publish|publication|thesis|journal|conference|arxiv|doi|interest)/.test(q)) {
    const parts = [];
    if (interests.length > 0) {
      parts.push(`focuses on ${interests.slice(0, 4).map((r) => r.title).join(", ")}`);
    }
    if (papers.length > 0) {
      parts.push(
        `has ${papers.length} research work${papers.length > 1 ? "s" : ""} including ${papers
          .slice(0, 2)
          .map((p) => `"${p.title}" (${p.status})`)
          .join(" and ")}`
      );
    }
    if (parts.length > 0) {
      return `${name} ${parts.join(" and ")}. Visit the /research page to read full abstracts and copy BibTeX citations!`;
    }
    return `You can check the dedicated /research page for ${name}'s latest research interests and publications.`;
  }

  // Projects / Work / Portfolio
  if (/(project|work|build|built|app|website|portfolio|demo|github|repo)/.test(q)) {
    if (projects.length === 0) {
      return `${name} has several exciting projects in progress. Feel free to reach out via the contact section to discuss specific work!`;
    }
    const top = projects
      .slice(0, 4)
      .map((p) => `${p.title} (${p.category.toUpperCase()})`)
      .join(", ");
    const more = projects.length > 4 ? ` — plus ${projects.length - 4} more` : "";
    return `${name} has built ${projects.length} project${projects.length > 1 ? "s" : ""}, including ${top}${more}. Scroll through the showcase or visit /projects for live demos and source code!`;
  }

  // Experience / Career / Job / Work History
  if (/(experience|career|job|company|worked|intern|role|history)/.test(q)) {
    if (experiences.length === 0) {
      return `You can check the Experience section or reach out to ${name} directly via the Contact form for career details.`;
    }
    const summary = experiences
      .slice(0, 3)
      .map((e) => `${e.role} at ${e.company} (${e.duration})`)
      .join("; ");
    return `${name}'s experience includes: ${summary}. Click any row in the Career Ledger on the homepage to read full details!`;
  }

  // Education / University / Degree / CGPA
  if (/(education|degree|university|school|college|study|studied|cgpa|gpa|academic|honors)/.test(q)) {
    if (education.length === 0) {
      return `Check the Education section on the homepage for ${name}'s academic background.`;
    }
    const e = education[0];
    const gpa = e.gpa ? ` (${e.gpa})` : "";
    return `${name} completed/is pursuing ${e.degree} at ${e.school} (${e.year})${gpa}. Scroll to the Education & Honors section for achievements!`;
  }

  // Blogs / Articles / Writing
  if (/(blog|article|write|writing|post|essay|read|medium)/.test(q)) {
    if (blogs.length === 0) {
      return `Visit the /blogs page to check out ${name}'s upcoming articles and technical notes!`;
    }
    const titles = blogs.slice(0, 3).map((b) => `"${b.title}"`).join(", ");
    return `${name} has published ${blogs.length} article${blogs.length > 1 ? "s" : ""}, including ${titles}. Visit /blogs to read them directly inside the site!`;
  }

  // Certificates / Credentials
  if (/(cert|certificate|certification|credential|badge|course)/.test(q)) {
    if (certs.length === 0) {
      return `Check the /projects page to view ${name}'s verified certifications.`;
    }
    const list = certs.slice(0, 3).map((c) => `${c.title} (${c.issuer})`).join(", ");
    return `${name} holds ${certs.length} certification${certs.length > 1 ? "s" : ""}, including ${list}. Visit /projects to view and verify them!`;
  }

  // Resume / CV
  if (/(resume|cv|download|pdf)/.test(q)) {
    return data.resumeUrl
      ? `You can download ${name}'s resume directly using the Resume button in the hero section or via the ⌘K quick menu!`
      : `Please reach out via the contact section to request ${name}'s latest resume PDF.`;
  }

  // Contact / Email / Hire / Freelance / Location
  if (/(contact|email|mail|reach|hire|freelance|collab|message|location|where|based|available)/.test(q)) {
    const emailPart = data.email ? `at ${data.email}` : "via the contact form below";
    const locPart = data.location ? ` Based in ${data.location}.` : "";
    const statusPart =
      data.availableForWork === false
        ? " Currently booked, but happy to chat about future opportunities!"
        : ` ${data.availabilityText || "Available for select projects and roles!"}`;
    return `You can reach ${name} ${emailPart} or send a quick note right inside the Contact section at the bottom of the homepage.${locPart}${statusPart}`;
  }

  // About / Who is
  if (/(about|who|bio|yourself|arnob|summary|intro)/.test(q)) {
    const bio = strip(data.about).slice(0, 220);
    return `${name} — ${data.tagline}. ${bio}${bio.length >= 220 ? "…" : ""}`;
  }

  // Helpful general fallback
  return `I'm ${name}'s portfolio assistant! I can tell you about ${name}'s skills (${skills.length}), projects (${projects.length}), research (${papers.length}), blogs (${blogs.length}), education, experience, or how to get in touch. What would you like to explore?`;
}

export async function POST(request) {
  const ip = getClientIp(request);

  const limit = checkRateLimit(`chat:${ip}`, { max: 25, windowSeconds: 300 });
  if (!limit.allowed) {
    return NextResponse.json({
      success: true,
      reply: `You're sending too many messages. Please wait ${limit.retryAfterSeconds}s and try again.`,
    });
  }

  try {
    const body = await request.json();
    const message = sanitizeString(body.message, 1000);

    if (!message) {
      return NextResponse.json({
        success: true,
        reply: "It looks like you didn't type anything. Ask me about skills, projects, research, or contact info!",
      });
    }

    // Log visitor AI chatbot inquiry asynchronously
    recordAnalyticsEvent(request, {
      eventType: "chat_message",
      path: "/",
      target: "AI Chatbot Question",
      detail: message.slice(0, 180),
    }).catch(() => {});

    const data = await getPortfolioData();
    const geminiKey = process.env.GEMINI_API_KEY;
    const groqKey = process.env.GROQ_API_KEY;
    const hfKey = process.env.HUGGINGFACE_API_KEY;
    const rawHfModel = process.env.HUGGINGFACE_MODEL || "";
    const configuredHfModel =
      !rawHfModel || rawHfModel === "Qwen/Qwen2.5-7B-Instruct"
        ? "meta-llama/Llama-3.1-8B-Instruct"
        : rawHfModel;

    const buildSystemPrompt = () => {
      const skillsList =
        data.skills?.map((s) => s.name).join(", ") || "various technologies";
      const projectsList =
        data.projects
          ?.slice(0, 6)
          .map((p) => `${p.title} (${p.category})`)
          .join(", ") || "various projects";
      const researchList =
        data.researchInterests?.slice(0, 5).map((r) => r.title).join(", ") || "";
      const papersList =
        data.researchPapers
          ?.slice(0, 5)
          .map((p) => `${p.title} (${p.status}, ${p.year})`)
          .join(", ") || "";

      return `You are the friendly AI assistant on ${data.name}'s portfolio website.

ABOUT ${data.name?.toUpperCase()}:
- Role: ${data.tagline || "Professional Developer"}
- Location: ${data.location || "Available globally"}
- Bio: ${String(data.about || "").replace(/<[^>]+>/g, " ").trim().slice(0, 600)}
- Skills: ${skillsList}
- Notable Projects: ${projectsList}
${researchList ? `- Research Interests: ${researchList}` : ""}
${papersList ? `- Research Works: ${papersList}` : ""}
- Email: ${data.email || "Available via contact form"}

RULES:
1. Only answer about ${data.name}'s professional background, skills, projects, research, education, and services.
2. Keep replies concise (max 2-3 sentences), warm, and helpful.
3. If unsure, suggest using the contact form.`;
    };

    // 1. Optional free-tier Google Gemini API (no card required)
    if (geminiKey) {
      try {
        const systemPrompt = buildSystemPrompt();
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(geminiKey)}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: systemPrompt }] },
              contents: [{ role: "user", parts: [{ text: message }] }],
              generationConfig: { maxOutputTokens: 220, temperature: 0.7 },
            }),
          }
        );
        if (res.ok) {
          const result = await res.json();
          const reply = result?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
          if (reply) {
            return NextResponse.json({ success: true, reply, source: "gemini" });
          }
        }
      } catch {
        // Fall through silently to next provider / built-in portfolio assistant
      }
    }

    // 2. Optional free-tier Groq API (no card required)
    if (groqKey) {
      try {
        const systemPrompt = buildSystemPrompt();
        const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${groqKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: process.env.GROQ_MODEL || "llama-3.1-8b-instant",
            messages: [
              { role: "system", content: systemPrompt },
              { role: "user", content: message },
            ],
            max_tokens: 220,
            temperature: 0.7,
          }),
        });
        if (res.ok) {
          const result = await res.json();
          const reply = result?.choices?.[0]?.message?.content?.trim();
          if (reply) {
            return NextResponse.json({ success: true, reply, source: "groq" });
          }
        }
      } catch {
        // Fall through silently to next provider / built-in portfolio assistant
      }
    }

    // 3. Hugging Face Router (auto-pauses for 30m on 401/402 billing errors to avoid noisy logs)
    if (hfKey && Date.now() >= hfCooldownUntil) {
      const systemPrompt = buildSystemPrompt();
      try {
        const response = await fetch(
          "https://router.huggingface.co/v1/chat/completions",
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${hfKey}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              model: configuredHfModel,
              messages: [
                { role: "system", content: systemPrompt },
                { role: "user", content: message },
              ],
              max_tokens: 220,
              temperature: 0.7,
            }),
          }
        );

        if (response.ok) {
          const result = await response.json();
          const reply = result?.choices?.[0]?.message?.content?.trim();
          if (reply) {
            return NextResponse.json({ success: true, reply, source: "llm" });
          }
        } else if (response.status === 401 || response.status === 402) {
          // Pause HF attempts for 30 minutes and use built-in MongoDB portfolio assistant cleanly
          hfCooldownUntil = Date.now() + 30 * 60 * 1000;
        }
      } catch {
        // Fall back silently to live MongoDB portfolio assistant
      }
    }

    // Seamless fallback powered by real MongoDB portfolio data
    const reply = buildPortfolioReply(message, data);
    return NextResponse.json({ success: true, reply, source: "portfolio-data" });
  } catch (error) {
    console.error("Chat API error:", error);
    return NextResponse.json({
      success: false,
      reply: "Oops! Something went wrong. Please try again in a moment.",
    });
  }
}
