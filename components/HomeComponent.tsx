"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Mail,
  MapPin,
  CheckCircle2,
  ExternalLink,
  User,
  Phone,
  Globe,
  FileText,
  Download,
  Copy,
  Check,
  Terminal,
  Sparkles,
  Play,
  X,
  Github,
  Linkedin,
  Instagram,
  Facebook,
  Gamepad2,
  Plus,
  Minus,
  Send,
  Loader2,
  AlertCircle,
  BookOpen,
  Calendar,
  GraduationCap,
  FlaskConical,
  Award,
} from "lucide-react";
import { PortfolioData, ContactDetail, Project } from "@/types";
import { apiClient } from "@/services/apiClient";
import RichContent from "./RichContent";
import Reveal from "./Reveal";
import MagneticButton from "./MagneticButton";
import InteractiveTerminal from "./InteractiveTerminal";
import BugCatcherGame from "./BugCatcherGame";
import ScrambleText from "./ScrambleText";
import { usePortfolioUI } from "./ThemeProvider";

interface HomeProps {
  data: PortfolioData;
}

const getYoutubeId = (url: string): string | null => {
  const match = url.match(
    /^.*(youtu\.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/
  );
  return match && match[2].length === 11 ? match[2] : null;
};

const PROCESS_STEPS = [
  {
    step: "01",
    title: "Discover",
    summary: "Align on goals, user flows, edge cases, and technical direction before writing code.",
    tags: ["Scope", "User Flows", "Architecture"],
  },
  {
    step: "02",
    title: "Design",
    summary: "Shape strong visual hierarchy, purposeful motion, and crisp responsive layouts.",
    tags: ["Wireframes", "UI System", "Interaction"],
  },
  {
    step: "03",
    title: "Engineer",
    summary: "Build fast, strongly typed frontend experiences backed by clean APIs and data models.",
    tags: ["React / Next.js", "APIs", "Optimization"],
  },
  {
    step: "04",
    title: "Ship",
    summary: "Deploy with SEO, monitoring, and fast iteration loops based on real feedback.",
    tags: ["Production", "SEO", "Polish"],
  },
];

const CONTACT_TOPICS = ["Freelance Project", "Full-Time Role", "Collaboration", "Just Saying Hi"];

const BURST = [
  { tx: "-60px", ty: "-54px", rot: "-30deg", color: "#e4ff75" },
  { tx: "65px", ty: "-48px", rot: "45deg", color: "#4ade80" },
  { tx: "-28px", ty: "-72px", rot: "15deg", color: "#f4f3ef" },
  { tx: "32px", ty: "-68px", rot: "-20deg", color: "#e4ff75" },
  { tx: "-75px", ty: "-12px", rot: "55deg", color: "#f4f3ef" },
  { tx: "75px", ty: "-10px", rot: "-50deg", color: "#4ade80" },
];

const HomeComponent: React.FC<HomeProps> = ({ data }) => {
  const { openChat, focusContact, contactTopic } = usePortfolioUI();

  const [heroMode, setHeroMode] = useState<"portrait" | "terminal" | "play">("portrait");
  const [heroOffset, setHeroOffset] = useState({ x: 0, y: 0 });
  const heroRef = useRef<HTMLElement>(null);
  const [localClock, setLocalClock] = useState("");
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [activeVideo, setActiveVideo] = useState<string | null>(null);
  const [skillCategory, setSkillCategory] = useState<string>("All");
  const [openExpId, setOpenExpId] = useState<string | null>(data.experiences?.[0]?.id || null);
  const [activeStep, setActiveStep] = useState(0);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Inline compact contact state
  const [selectedTopic, setSelectedTopic] = useState(CONTACT_TOPICS[0]);
  const [formData, setFormData] = useState({ name: "", email: "", message: "" });
  const [formStatus, setFormStatus] = useState<"idle" | "sending" | "success" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const [burstId, setBurstId] = useState(0);

  useEffect(() => {
    if (contactTopic && CONTACT_TOPICS.includes(contactTopic)) {
      setSelectedTopic(contactTopic);
    }
  }, [contactTopic]);

  // Live local clock in Hero header (Asia/Dhaka)
  useEffect(() => {
    const updateClock = () => {
      try {
        const formatted = new Intl.DateTimeFormat("en-US", {
          timeZone: "Asia/Dhaka",
          hour: "2-digit",
          minute: "2-digit",
          hour12: true,
        }).format(new Date());
        setLocalClock(formatted);
      } catch {
        setLocalClock("");
      }
    };
    updateClock();
    const id = window.setInterval(updateClock, 30000);
    return () => window.clearInterval(id);
  }, []);

  const experiences = data.experiences || [];
  const education = data.education || [];
  const skills = useMemo(() => data.skills || [], [data.skills]);
  const contactDetails = data.contactDetails || [];
  const projects = useMemo(() => data.projects || [], [data.projects]);
  const certifications = data.certifications || [];
  const blogs = useMemo(() => data.blogs || [], [data.blogs]);
  const researchInterests = useMemo(
    () => data.researchInterests || [],
    [data.researchInterests]
  );
  const researchPapers = useMemo(
    () => data.researchPapers || [],
    [data.researchPapers]
  );
  const previewPapers = useMemo(() => {
    const ordered =
      researchPapers.filter((p) => p.featured).length > 0
        ? [
            ...researchPapers.filter((p) => p.featured),
            ...researchPapers.filter((p) => !p.featured),
          ]
        : researchPapers;
    return ordered.slice(0, 3);
  }, [researchPapers]);
  const highlights = data.highlights?.length
    ? data.highlights
    : [
        { id: "hl-1", title: "Clean Architecture", subtitle: "Maintainable, typed systems" },
        { id: "hl-2", title: "UI Precision", subtitle: "Fast, responsive interfaces" },
        { id: "hl-3", title: "Idea to Launch", subtitle: "End-to-end product shipping" },
      ];

  const skillCategories = useMemo(() => {
    const unique = Array.from(
      new Set(skills.map((s) => (s.category || "").trim()).filter(Boolean))
    );
    return unique.length > 0 ? ["All", ...unique] : [];
  }, [skills]);

  const filteredSkills = useMemo(() => {
    if (skillCategory === "All") return skills;
    return skills.filter((s) => (s.category || "").trim() === skillCategory);
  }, [skills, skillCategory]);

  // Split skills into 2 smooth opposing slider rows for 15–20+ technologies
  const midpoint = Math.ceil(filteredSkills.length / 2);
  const rowOneBase = filteredSkills.slice(0, midpoint);
  const rowTwoBase = filteredSkills.length > 3 ? filteredSkills.slice(midpoint) : filteredSkills;
  const repeatForMarquee = <T,>(arr: T[]) => {
    if (arr.length === 0) return [];
    const copies = arr.length < 5 ? 6 : arr.length < 9 ? 4 : 2;
    return Array.from({ length: copies }).flatMap(() => arr);
  };
  const sliderRowOne = repeatForMarquee(rowOneBase);
  const sliderRowTwo = repeatForMarquee(rowTwoBase);

  // Full-viewport scroll showcase slices (3–5 items, then "See All")
  const showcaseProjects = useMemo(() => {
    const sorted =
      projects.filter((p) => p.featured).length > 0
        ? [...projects.filter((p) => p.featured), ...projects.filter((p) => !p.featured)]
        : projects;
    return sorted.slice(0, 5);
  }, [projects]);

  const showcaseBlogs = useMemo(() => blogs.slice(0, 4), [blogs]);

  const available = data.availableForWork ?? true;
  const availabilityLabel =
    data.availabilityText || (available ? "Available for select work" : "Currently booked");

  const copyText = (text: string, key: string) => {
    if (!text) return;
    navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1600);
  };

  const updateHeroPointer = (clientX: number, clientY: number, el: HTMLElement) => {
    const rect = el.getBoundingClientRect();
    const px = clientX - rect.left;
    const py = clientY - rect.top;
    const nx = px / rect.width - 0.5;
    const ny = py / rect.height - 0.5;
    setHeroOffset({ x: nx, y: ny });
    if (heroRef.current) {
      heroRef.current.style.setProperty("--hx", `${px}px`);
      heroRef.current.style.setProperty("--hy", `${py}px`);
    }
  };

  const handleHeroMouse = (e: React.MouseEvent<HTMLElement>) => {
    updateHeroPointer(e.clientX, e.clientY, e.currentTarget);
  };

  const handleHeroTouch = (e: React.TouchEvent<HTMLElement>) => {
    const touch = e.touches[0];
    if (!touch) return;
    updateHeroPointer(touch.clientX, touch.clientY, e.currentTarget);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.email.trim() || !formData.message.trim()) {
      setFormStatus("error");
      setErrorMessage("Fill in name, email & a short note.");
      return;
    }

    setFormStatus("sending");
    setErrorMessage("");
    const result = await apiClient.sendEmail({
      name: formData.name,
      email: formData.email,
      message: `[Topic: ${selectedTopic}]\n\n${formData.message}`,
    });

    if (result.success) {
      setFormStatus("success");
      setBurstId((b) => b + 1);
      setFormData({ name: "", email: "", message: "" });
      setTimeout(() => setFormStatus("idle"), 4500);
    } else {
      setFormStatus("error");
      setErrorMessage(result.error || "Could not send. Try again.");
    }
  };

  const getContactIcon = (icon: ContactDetail["icon"]) => {
    switch (icon) {
      case "phone":
        return <Phone size={12} />;
      case "map-pin":
        return <MapPin size={12} />;
      case "globe":
        return <Globe size={12} />;
      default:
        return <Mail size={12} />;
    }
  };

  const socialItems = [
    { key: "github", url: data.socials?.github, Icon: Github, label: "GitHub" },
    { key: "linkedin", url: data.socials?.linkedin, Icon: Linkedin, label: "LinkedIn" },
    { key: "instagram", url: data.socials?.instagram, Icon: Instagram, label: "Instagram" },
    { key: "facebook", url: data.socials?.facebook, Icon: Facebook, label: "Facebook" },
  ].filter((s) => s.url);

  const initials = (data.name || "AD")
    .split(" ")
    .filter(Boolean)
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const words = (data.tagline || "Creative Developer").trim().split(/\s+/);
  const firstLine = words.slice(0, Math.ceil(words.length / 2)).join(" ");
  const secondLine = words.slice(Math.ceil(words.length / 2)).join(" ");

  return (
    <div className="relative">
      {/* ── 1. POSTER HERO: X-RAY CRAFT BACKDROP + GIANT AD MONOGRAM ── */}
      <section
        id="hero-top"
        ref={heroRef}
        onMouseMove={handleHeroMouse}
        onMouseLeave={() => setHeroOffset({ x: 0, y: 0 })}
        onTouchStart={handleHeroTouch}
        onTouchMove={handleHeroTouch}
        className="hero-stage relative max-w-7xl mx-auto px-4 sm:px-8 pt-8 md:pt-14 pb-16 md:pb-24 overflow-hidden"
      >
        {/* LAYER 0: Creative Isometric Tech/AI/Research Backdrop + Cursor/Touch X-Ray Scanner */}
        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute inset-x-0 top-0 h-[440px] sm:h-[540px] md:h-[640px] lg:inset-0 lg:h-auto z-0 overflow-hidden transition-transform duration-500 ease-out"
          style={{
            transform: `translate3d(${heroOffset.x * -10}px, ${heroOffset.y * -8}px, 0) scale(1.04)`,
          }}
        >
          <Image
            src="/hero-craft.jpg"
            alt=""
            fill
            priority
            sizes="100vw"
            className="hero-craft-img object-cover object-[70%_50%] md:object-[68%_50%] lg:object-right"
          />
          {/* Luminous cursor/touch X-ray highlight layer */}
          <div className="hero-xray-layer absolute inset-0">
            <Image
              src="/hero-craft.jpg"
              alt=""
              fill
              sizes="100vw"
              className="hero-xray-img object-cover object-[70%_50%] md:object-[68%_50%] lg:object-right"
            />
          </div>
          {/* Quiet vignette so foreground headline text stays razor-sharp on both mobile & desktop */}
          <div className="absolute inset-0 bg-gradient-to-b from-[var(--bg-canvas)]/65 via-[var(--bg-canvas)]/15 to-[var(--bg-canvas)] md:bg-gradient-to-r md:from-[var(--bg-canvas)] md:via-[var(--bg-canvas)]/55 md:to-transparent" />
          <div className="absolute inset-x-0 top-0 h-20 md:h-24 bg-gradient-to-b from-[var(--bg-canvas)] to-transparent" />
          <div className="absolute inset-x-0 bottom-0 h-24 md:h-20 bg-gradient-to-t from-[var(--bg-canvas)] to-transparent" />
        </div>

        {/* LAYER 1: FULL-SIZE, BOLD, PALETTE-REACTIVE MONOGRAM ("AD") */}
        <div
          aria-hidden="true"
          className="hero-monogram pointer-events-none select-none absolute right-[1%] sm:right-[2%] top-[7.25rem] sm:top-[6.5rem] md:top-[7.5rem] font-display font-extrabold text-[32vw] sm:text-[28vw] md:text-[24vw] leading-[0.82] tracking-[-0.06em] transition-transform duration-300 ease-out z-[1]"
          style={{
            transform: `translate3d(${heroOffset.x * -28}px, ${heroOffset.y * -20}px, 0)`,
          }}
        >
          {initials}
        </div>

        {/* Meta Header Row (ALWAYS sits on clean open space above AD!) */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 mb-10 md:mb-14 font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--text-muted)]">
          <div className="flex items-center gap-3">
            <span
              className={`w-2 h-2 rounded-full ${
                available ? "bg-emerald-400" : "bg-zinc-500"
              }`}
            />
            <span>{availabilityLabel}</span>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            {data.location && (
              <span className="inline-flex items-center gap-1.5">
                <MapPin size={12} className="text-[var(--accent-primary)]" /> {data.location}
              </span>
            )}
            {localClock && (
              <span className="text-[var(--text-secondary)]">
                ● {localClock}
              </span>
            )}
            <span>Portfolio / {new Date().getFullYear()}</span>
          </div>
        </div>

        {/* Monumental Display Masthead */}
        <div className="relative z-10 mb-12 md:mb-16">
          <p className="font-mono text-xs sm:text-sm uppercase tracking-[0.22em] text-[var(--accent-primary)] font-bold mb-4">
            {data.name}
          </p>
          <h1 className="font-display font-bold tracking-[-0.045em] leading-[0.94] text-[clamp(2.25rem,7.6vw,6.6rem)] text-[var(--text-primary)] drop-shadow-[0_2px_20px_rgba(0,0,0,0.35)]">
            <span className="sr-only">{data.name} — </span>
            <span className="block">{firstLine}</span>
            {secondLine && (
              <span className="block md:pl-[7%]">
                <span className="text-stroke mr-4 hidden sm:inline">→</span>
                <span className="text-[var(--accent-primary)]">{secondLine}</span>
              </span>
            )}
          </h1>
          {/* Interactive Scramble Capability Strip */}
          <div className="mt-6 flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em]">
            {[
              { label: "Full-Stack Web", href: "#projects-showcase" },
              { label: "Mobile Apps", href: "/projects" },
              { label: "AI & Research", href: "#research" },
              { label: "UI Engineering", href: "#skills" },
            ].map((cap) => (
              <a
                key={cap.label}
                href={cap.href}
                className="px-3 py-1.5 border border-[var(--border-subtle)] hover:border-[var(--accent-primary)] bg-[var(--bg-canvas)]/70 backdrop-blur-sm text-[var(--text-secondary)] hover:text-[var(--accent-primary)] transition-colors"
              >
                <ScrambleText text={cap.label} />
              </a>
            ))}
          </div>
        </div>

        {/* Hairline Split Lower Row */}
        <div className="relative z-10 border-t border-[var(--border-subtle)] pt-8 md:pt-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Intro + Magnetic CTAs */}
          <div className="lg:col-span-5 space-y-7">
            <div className="text-base sm:text-lg text-[var(--text-secondary)] leading-relaxed max-w-md">
              <RichContent html={data.heroSubtitle || ""} />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <MagneticButton>
                <a
                  href="#projects-showcase"
                  className="inline-flex items-center gap-2 px-6 py-3.5 btn-accent text-xs font-mono font-bold uppercase tracking-[0.14em]"
                >
                  <ScrambleText text="Explore Projects" /> <ArrowRight size={14} />
                </a>
              </MagneticButton>

              {data.resumeUrl && (
                <MagneticButton>
                  <a
                    href={data.resumeUrl}
                    download={data.resumeFilename ? `${data.resumeFilename}.pdf` : "Resume.pdf"}
                    className="inline-flex items-center gap-2 px-5 py-3.5 border border-[var(--border-strong)] hover:border-[var(--accent-primary)] text-xs font-mono uppercase tracking-[0.14em] text-[var(--text-primary)] transition-colors"
                  >
                    <FileText size={14} /> Resume <Download size={12} />
                  </a>
                </MagneticButton>
              )}

              <button
                type="button"
                onClick={openChat}
                className="inline-flex items-center gap-1.5 px-4 py-3.5 text-xs font-mono uppercase tracking-[0.14em] text-[var(--text-muted)] hover:text-[var(--accent-primary)] transition-colors"
              >
                <Sparkles size={13} /> Ask AI
              </button>
            </div>

            {data.email && (
              <button
                type="button"
                onClick={() => copyText(data.email, "hero-email")}
                className="inline-flex items-center gap-2.5 text-xs font-mono text-[var(--text-muted)] hover:text-[var(--text-primary)] border-b border-dashed border-[var(--border-strong)] pb-1 transition-colors"
              >
                {copiedKey === "hero-email" ? (
                  <>
                    <Check size={13} className="text-emerald-400" />
                    <span className="text-emerald-400">Copied {data.email}</span>
                  </>
                ) : (
                  <>
                    <Copy size={12} />
                    <span>{data.email}</span>
                  </>
                )}
              </button>
            )}
          </div>

          {/* Middle Architectural Index Stats */}
          <div className="lg:col-span-3 grid grid-cols-2 lg:grid-cols-1 gap-4 lg:border-l lg:border-[var(--border-subtle)] lg:pl-8 font-mono">
            {[
              { n: String(projects.length).padStart(2, "0"), l: "Projects" },
              { n: String(blogs.length).padStart(2, "0"), l: "Articles" },
              { n: String(skills.length).padStart(2, "0"), l: "Technologies" },
              { n: String(certifications.length).padStart(2, "0"), l: "Certificates" },
            ]
              .filter((s) => Number(s.n) > 0)
              .map((s) => (
                <div key={s.l} className="flex items-baseline justify-between gap-4 border-b border-[var(--border-subtle)] pb-2.5">
                  <span className="text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                    {s.l}
                  </span>
                  <span className="font-display text-2xl font-bold text-[var(--text-primary)]">
                    {s.n}
                  </span>
                </div>
              ))}
          </div>

          {/* Right: Mouse-Parallax Interactive Frame (Portrait | Shell | Play) */}
          <div
            className="lg:col-span-4 transition-transform duration-300 ease-out"
            style={{
              transform: `translate3d(${heroOffset.x * 16}px, ${heroOffset.y * 12}px, 0)`,
            }}
          >
            <div className="flex items-center justify-between mb-2 font-mono text-[10px] uppercase tracking-[0.16em]">
              <div className="flex items-center gap-4">
                {[
                  { id: "portrait" as const, label: "Portrait", Icon: User },
                  { id: "terminal" as const, label: "Shell", Icon: Terminal },
                  { id: "play" as const, label: "Play", Icon: Gamepad2 },
                ].map(({ id, label, Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setHeroMode(id)}
                    className={`inline-flex items-center gap-1 pb-1 border-b transition-colors ${
                      heroMode === id
                        ? "border-[var(--accent-primary)] text-[var(--text-primary)] font-bold"
                        : "border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    <Icon size={11} /> {label}
                  </button>
                ))}
              </div>
              <span className="text-[var(--accent-primary)]">
                0{heroMode === "portrait" ? 1 : heroMode === "terminal" ? 2 : 3}
              </span>
            </div>

            {heroMode === "portrait" ? (
              <div
                onClick={() => setHeroMode("play")}
                className="relative aspect-[4/4.2] border border-[var(--border-strong)] bg-[var(--bg-surface)] overflow-hidden group cursor-pointer"
              >
                {data.profileImageUrl ? (
                  <Image
                    src={data.profileImageUrl}
                    alt={data.name}
                    fill
                    priority
                    sizes="(max-width: 1024px) 100vw, 33vw"
                    className="object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <User size={72} className="text-[var(--text-muted)] opacity-30" />
                  </div>
                )}
                <span className="absolute top-2.5 left-2.5 w-3.5 h-3.5 border-t-2 border-l-2 border-[var(--accent-primary)]" />
                <span className="absolute top-2.5 right-2.5 w-3.5 h-3.5 border-t-2 border-r-2 border-[var(--accent-primary)]" />
                <span className="absolute bottom-2.5 left-2.5 w-3.5 h-3.5 border-b-2 border-l-2 border-[var(--accent-primary)]" />
                <span className="absolute bottom-2.5 right-2.5 w-3.5 h-3.5 border-b-2 border-r-2 border-[var(--accent-primary)]" />
              </div>
            ) : heroMode === "terminal" ? (
              <InteractiveTerminal data={data} />
            ) : (
              <BugCatcherGame />
            )}
          </div>
        </div>
      </section>

      {/* ── 2. FULL-VIEWPORT SCROLL-STACK PROJECTS SHOWCASE ── */}
      {showcaseProjects.length > 0 && (
        <section id="projects-showcase" className="border-t border-[var(--border-subtle)]">
          <div className="max-w-7xl mx-auto px-4 sm:px-8 pt-16 pb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[var(--accent-primary)] mb-2">
                01 / Featured Showcase
              </p>
              <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[var(--text-primary)]">
                Scroll through the work.
              </h2>
            </div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
              {showcaseProjects.length} Highlighted &bull; {projects.length} Total
            </p>
          </div>

          {/* Each project fills the viewport; scrolling glides the next project over it! */}
          <div className="max-w-7xl mx-auto px-4 sm:px-8 space-y-6 pb-8">
            {showcaseProjects.map((project, idx) => (
              <div
                key={project.id}
                style={{ top: `${76 + Math.min(idx, 3) * 10}px` }}
                className="md:sticky md:min-h-[80vh] border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-[0_-18px_60px_-20px_rgba(0,0,0,0.45)] flex flex-col justify-between overflow-hidden"
              >
                <div className="grid grid-cols-1 lg:grid-cols-12 flex-1">
                  {/* Image Half */}
                  <div
                    onClick={() => setSelectedProject(project)}
                    className="lg:col-span-7 relative min-h-[260px] sm:min-h-[360px] lg:min-h-full bg-[var(--bg-surface-elevated)] overflow-hidden cursor-pointer group border-b lg:border-b-0 lg:border-r border-[var(--border-subtle)]"
                  >
                    {project.imageUrl ? (
                      <Image
                        src={project.imageUrl}
                        alt={project.title}
                        fill
                        sizes="(max-width: 1024px) 100vw, 58vw"
                        className="object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <span className="font-display text-7xl font-bold text-[var(--border-strong)]">
                          0{idx + 1}
                        </span>
                      </div>
                    )}
                    <div className="absolute top-5 left-5 flex items-center gap-2">
                      <span className="px-3 py-1 bg-black/75 backdrop-blur text-white font-mono text-[10px] uppercase tracking-widest border border-white/15">
                        {project.category}
                      </span>
                      {project.featured && (
                        <span className="px-3 py-1 bg-[var(--accent-primary)] text-[var(--accent-ink)] font-mono text-[10px] font-bold uppercase tracking-widest">
                          Featured
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Details Half */}
                  <div className="lg:col-span-5 p-6 sm:p-10 lg:p-12 flex flex-col justify-between gap-8">
                    <div className="space-y-5">
                      <div className="flex items-center justify-between font-mono text-xs uppercase tracking-[0.2em]">
                        <span className="text-[var(--accent-primary)] font-bold">
                          Project {String(idx + 1).padStart(2, "0")} / {String(showcaseProjects.length).padStart(2, "0")}
                        </span>
                        <span className="text-[var(--text-muted)]">Scroll ↓</span>
                      </div>

                      <h3 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-[var(--text-primary)] leading-[1.04]">
                        {project.title}
                      </h3>

                      <div className="text-sm sm:text-base text-[var(--text-secondary)] line-clamp-5 leading-relaxed">
                        <RichContent html={project.description || ""} />
                      </div>

                      {project.techStack && project.techStack.length > 0 && (
                        <div className="flex flex-wrap gap-2 pt-2">
                          {project.techStack.slice(0, 6).map((tech) => (
                            <span
                              key={tech}
                              className="px-2.5 py-1 border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] font-mono text-[11px] text-[var(--text-secondary)]"
                            >
                              {tech}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="pt-6 border-t border-[var(--border-subtle)] flex flex-wrap items-center gap-3">
                      {project.link && (
                        <a
                          href={project.link}
                          target="_blank"
                          rel="noreferrer"
                          className="btn-accent inline-flex items-center gap-2 px-5 py-3 font-mono text-xs font-bold uppercase tracking-wider"
                        >
                          Live Demo <ArrowUpRight size={14} />
                        </a>
                      )}
                      {project.repoUrl && (
                        <a
                          href={project.repoUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-2 px-4 py-3 border border-[var(--border-strong)] hover:border-[var(--accent-primary)] font-mono text-xs uppercase tracking-wider text-[var(--text-primary)] transition-colors"
                        >
                          <Github size={14} /> Code
                        </a>
                      )}
                      {project.videoUrl && (
                        <button
                          type="button"
                          onClick={() => setActiveVideo(project.videoUrl)}
                          className="inline-flex items-center gap-2 px-4 py-3 border border-[var(--border-subtle)] hover:border-[var(--accent-primary)] font-mono text-xs uppercase tracking-wider text-[var(--text-secondary)] transition-colors"
                        >
                          <Play size={13} /> Demo
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setSelectedProject(project)}
                        className="ml-auto font-mono text-xs text-[var(--text-muted)] hover:text-[var(--accent-primary)] underline underline-offset-4"
                      >
                        Full Details
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}

            {/* See All Projects CTA right after the 3–5 stack */}
            <div className="pt-8">
              <Link
                href="/projects"
                className="group border border-[var(--border-strong)] hover:border-[var(--accent-primary)] bg-[var(--bg-surface)] p-8 sm:p-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6 transition-colors"
              >
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[var(--accent-primary)] mb-1">
                    Explore Full Archive
                  </p>
                  <h3 className="font-display text-2xl sm:text-4xl font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors">
                    See All {projects.length} Projects &amp; Certifications
                  </h3>
                </div>
                <span className="btn-accent inline-flex items-center gap-2 px-6 py-3.5 font-mono text-xs font-bold uppercase tracking-[0.14em] w-fit shrink-0">
                  Open Projects Page <ArrowUpRight size={15} />
                </span>
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* ── 3. CONTINUOUS DUAL-ROW TECH STACK SLIDER (15–20+) ─ */}
      {skills.length > 0 && (
        <section id="skills" className="border-t border-[var(--border-subtle)] py-20 md:py-24 space-y-10">
          <div className="max-w-7xl mx-auto px-4 sm:px-8 flex flex-col sm:flex-row sm:items-end justify-between gap-5">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[var(--accent-primary)] mb-2">
                02 / Tech Stack ({skills.length})
              </p>
              <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[var(--text-primary)]">
                Tools always in motion.
              </h2>
            </div>

            {skillCategories.length > 0 && (
              <div className="flex flex-wrap gap-3 font-mono text-[11px] uppercase tracking-wider">
                {skillCategories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSkillCategory(cat)}
                    className={`pb-0.5 border-b transition-colors ${
                      skillCategory === cat
                        ? "border-[var(--accent-primary)] text-[var(--accent-primary)] font-bold"
                        : "border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-4 overflow-hidden">
            {/* Row 1 glides left */}
            <div className="marquee-track relative overflow-hidden py-2">
              <div className="absolute left-0 top-0 bottom-0 w-16 sm:w-32 bg-gradient-to-r from-[var(--bg-canvas)] to-transparent z-10 pointer-events-none" />
              <div className="absolute right-0 top-0 bottom-0 w-16 sm:w-32 bg-gradient-to-l from-[var(--bg-canvas)] to-transparent z-10 pointer-events-none" />
              <div className="animate-marquee-left gap-3.5 px-2">
                {sliderRowOne.map((skill, idx) => (
                  <a
                    key={`r1-${skill.id}-${idx}`}
                    href={skill.docUrl || "#skills"}
                    target={skill.docUrl ? "_blank" : undefined}
                    rel={skill.docUrl ? "noreferrer" : undefined}
                    className="inline-flex items-center gap-2.5 sm:gap-3 px-4 py-3 sm:px-6 sm:py-4 border border-[var(--border-subtle)] hover:border-[var(--accent-primary)] bg-[var(--bg-surface)] text-sm sm:text-base font-display font-bold text-[var(--text-primary)] hover:text-[var(--accent-primary)] transition-colors whitespace-nowrap"
                  >
                    <span className={`w-2.5 h-2.5 rounded-full ${skill.icon || "bg-zinc-400"}`} />
                    {skill.name}
                    {skill.category && (
                      <span className="font-mono text-[10px] font-normal uppercase tracking-wider text-[var(--text-muted)]">
                        {skill.category}
                      </span>
                    )}
                  </a>
                ))}
              </div>
            </div>

            {/* Row 2 glides right */}
            <div className="marquee-track relative overflow-hidden py-2">
              <div className="absolute left-0 top-0 bottom-0 w-16 sm:w-32 bg-gradient-to-r from-[var(--bg-canvas)] to-transparent z-10 pointer-events-none" />
              <div className="absolute right-0 top-0 bottom-0 w-16 sm:w-32 bg-gradient-to-l from-[var(--bg-canvas)] to-transparent z-10 pointer-events-none" />
              <div className="animate-marquee-right gap-3.5 px-2">
                {sliderRowTwo.map((skill, idx) => (
                  <a
                    key={`r2-${skill.id}-${idx}`}
                    href={skill.docUrl || "#skills"}
                    target={skill.docUrl ? "_blank" : undefined}
                    rel={skill.docUrl ? "noreferrer" : undefined}
                    className="inline-flex items-center gap-2.5 sm:gap-3 px-4 py-3 sm:px-6 sm:py-4 border border-[var(--border-subtle)] hover:border-[var(--accent-primary)] bg-[var(--bg-surface)] text-sm sm:text-base font-display font-bold text-[var(--text-primary)] hover:text-[var(--accent-primary)] transition-colors whitespace-nowrap"
                  >
                    <span className={`w-2.5 h-2.5 rounded-full ${skill.icon || "bg-zinc-400"}`} />
                    {skill.name}
                    {skill.category && (
                      <span className="font-mono text-[10px] font-normal uppercase tracking-wider text-[var(--text-muted)]">
                        {skill.category}
                      </span>
                    )}
                  </a>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ── 4. FULL-VIEWPORT SCROLL-STACK BLOGS SHOWCASE ────── */}
      <section id="blogs" className="border-t border-[var(--border-subtle)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 pt-16 pb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[var(--accent-primary)] mb-2">
              03 / Journal &amp; Notes
            </p>
            <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[var(--text-primary)]">
              Latest Writings
            </h2>
          </div>
          <Link
            href="/blogs"
            className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.14em] text-[var(--text-secondary)] hover:text-[var(--accent-primary)] border-b border-[var(--border-strong)] pb-1 w-fit"
          >
            Open Blog Reader ({blogs.length}) <ArrowUpRight size={14} />
          </Link>
        </div>

        {showcaseBlogs.length > 0 ? (
          <div className="max-w-7xl mx-auto px-4 sm:px-8 space-y-6 pb-8">
            {showcaseBlogs.map((blog, idx) => (
              <div
                key={blog.id}
                style={{ top: `${78 + Math.min(idx, 3) * 10}px` }}
                className="md:sticky md:min-h-[74vh] border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-[0_-18px_60px_-20px_rgba(0,0,0,0.45)] overflow-hidden flex flex-col"
              >
                <div className="grid grid-cols-1 lg:grid-cols-12 flex-1">
                  <div className="lg:col-span-6 p-6 sm:p-10 lg:p-12 flex flex-col justify-between gap-8 order-2 lg:order-1">
                    <div className="space-y-5">
                      <div className="flex items-center justify-between font-mono text-xs uppercase tracking-[0.2em]">
                        <span className="inline-flex items-center gap-1.5 text-[var(--accent-primary)] font-bold">
                          <Calendar size={12} /> {blog.date || "Recent"}
                        </span>
                        <span className="text-[var(--text-muted)]">
                          Essay 0{idx + 1} / 0{showcaseBlogs.length}
                        </span>
                      </div>

                      <h3 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-[var(--text-primary)] leading-[1.06]">
                        {blog.title}
                      </h3>

                      <div className="text-sm sm:text-base text-[var(--text-secondary)] line-clamp-5 leading-relaxed">
                        <RichContent html={blog.excerpt || ""} />
                      </div>
                    </div>

                    <div className="pt-6 border-t border-[var(--border-subtle)] flex flex-wrap items-center gap-3">
                      <Link
                        href="/blogs"
                        className="btn-accent inline-flex items-center gap-2 px-5 py-3 font-mono text-xs font-bold uppercase tracking-wider"
                      >
                        <BookOpen size={14} /> Read on Blogs Page
                      </Link>
                      {blog.link && (
                        <a
                          href={blog.link}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 px-4 py-3 border border-[var(--border-strong)] font-mono text-xs uppercase tracking-wider text-[var(--text-primary)] hover:border-[var(--accent-primary)] transition-colors"
                        >
                          External <ArrowUpRight size={13} />
                        </a>
                      )}
                    </div>
                  </div>

                  <div className="lg:col-span-6 relative min-h-[240px] lg:min-h-full bg-[var(--bg-surface-elevated)] border-b lg:border-b-0 lg:border-l border-[var(--border-subtle)] order-1 lg:order-2">
                    {blog.imageUrl ? (
                      <Image
                        src={blog.imageUrl}
                        alt={blog.title}
                        fill
                        sizes="(max-width: 1024px) 100vw, 50vw"
                        className="object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <BookOpen size={56} className="text-[var(--text-muted)] opacity-30" />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}

            <div className="pt-8">
              <Link
                href="/blogs"
                className="group border border-[var(--border-strong)] hover:border-[var(--accent-primary)] bg-[var(--bg-surface)] p-8 sm:p-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6 transition-colors"
              >
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[var(--accent-primary)] mb-1">
                    Full Reader Experience
                  </p>
                  <h3 className="font-display text-2xl sm:text-4xl font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors">
                    See All {blogs.length} Blogs &amp; Articles
                  </h3>
                </div>
                <span className="btn-accent inline-flex items-center gap-2 px-6 py-3.5 font-mono text-xs font-bold uppercase tracking-[0.14em] w-fit shrink-0">
                  Go to Blogs Page <ArrowUpRight size={15} />
                </span>
              </Link>
            </div>
          </div>
        ) : (
          <div className="max-w-7xl mx-auto px-4 sm:px-8 pb-16">
            <div className="border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <p className="text-sm text-[var(--text-muted)]">
                Blog articles added in Portfolio Studio will appear here in full-screen showcase view.
              </p>
              <Link
                href="/blogs"
                className="btn-accent inline-flex items-center gap-2 px-5 py-2.5 font-mono text-xs font-bold uppercase tracking-wider shrink-0"
              >
                Open Blogs Page <ArrowUpRight size={14} />
              </Link>
            </div>
          </div>
        )}
      </section>

      {/* ── 5. ABOUT + WORKFLOW ─────────────────────────────── */}
      <section
        id="about"
        className="border-t border-[var(--border-subtle)] max-w-7xl mx-auto px-4 sm:px-8 py-20 md:py-24"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-14">
          <Reveal className="lg:col-span-6 space-y-8">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[var(--accent-primary)] mb-2">
                04 / About
              </p>
              <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[var(--text-primary)]">
                Craft, clarity &amp; momentum.
              </h2>
            </div>
            <div className="text-[15px] sm:text-base leading-relaxed">
              <RichContent html={data.about} />
            </div>
            <div className="border-t border-[var(--border-subtle)] divide-y divide-[var(--border-subtle)]">
              {highlights.map((item, idx) => (
                <div key={item.id} className="py-4 flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
                  <div className="flex items-baseline gap-4">
                    <span className="font-mono text-[11px] text-[var(--accent-primary)] font-bold">
                      0{idx + 1}
                    </span>
                    <span className="font-display font-bold text-base text-[var(--text-primary)]">
                      {item.title}
                    </span>
                  </div>
                  <span className="text-xs text-[var(--text-muted)] pl-8 sm:pl-0">{item.subtitle}</span>
                </div>
              ))}
            </div>
          </Reveal>

          <Reveal delay={80} className="lg:col-span-6 flex flex-col justify-center gap-6">
            <div className="p-6 sm:p-8 border border-[var(--border-subtle)] bg-[var(--bg-surface)] space-y-6">
              <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[var(--accent-primary)] font-bold">
                How I Work
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 border-b border-[var(--border-subtle)]">
                {PROCESS_STEPS.map((s, idx) => (
                  <button
                    key={s.step}
                    type="button"
                    onClick={() => setActiveStep(idx)}
                    className={`py-3 text-left font-mono text-[10px] sm:text-[11px] uppercase tracking-wider border-b-2 -mb-[1px] transition-colors ${
                      activeStep === idx
                        ? "border-[var(--accent-primary)] text-[var(--accent-primary)] font-bold"
                        : "border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    <span className="block opacity-60">{s.step}</span>
                    <span>{s.title}</span>
                  </button>
                ))}
              </div>
              <div key={activeStep} className="space-y-4 animate-pop-in">
                <h3 className="font-display text-2xl font-bold text-[var(--text-primary)]">
                  {PROCESS_STEPS[activeStep].step}. {PROCESS_STEPS[activeStep].title}
                </h3>
                <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
                  {PROCESS_STEPS[activeStep].summary}
                </p>
                <div className="flex flex-wrap gap-2 font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                  {PROCESS_STEPS[activeStep].tags.map((t) => (
                    <span key={t} className="px-2.5 py-1 border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]">
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ── 6. DEDICATED VIBRANT EDUCATION SHOWCASE ─────────── */}
      {education.length > 0 && (
        <section
          id="education"
          className="relative border-t border-[var(--border-subtle)] py-20 md:py-28 overflow-hidden"
          style={{
            background:
              "linear-gradient(135deg, rgba(var(--accent-rgb), 0.11) 0%, transparent 48%, rgba(var(--accent-rgb), 0.06) 100%)",
          }}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-24 w-96 h-96 rounded-full blur-[120px]"
            style={{ background: "rgba(var(--accent-rgb), 0.18)" }}
          />
          <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-8 space-y-12">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[var(--accent-primary)] font-bold inline-flex items-center gap-2 mb-2">
                  <GraduationCap size={15} /> 05 / Academic Foundation
                </p>
                <h2 className="font-display text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight text-[var(--text-primary)]">
                  Education &amp; <span className="text-[var(--accent-primary)]">Honors</span>
                </h2>
              </div>
              <span className="font-mono text-xs uppercase tracking-widest text-[var(--text-muted)]">
                {education.length} {education.length === 1 ? "Degree" : "Credentials"}
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {education.map((edu, idx) => (
                <Reveal key={edu.id} delay={idx * 70} className={education.length === 1 ? "lg:col-span-2" : ""}>
                  <div className="relative h-full border border-[var(--border-strong)] bg-[var(--bg-surface)]/95 p-7 sm:p-10 flex flex-col justify-between gap-6 overflow-hidden group hover:border-[var(--accent-primary)] transition-colors">
                    {/* Vibrant Top Accent Strip */}
                    <span className="absolute inset-x-0 top-0 h-1 bg-[var(--accent-primary)]" />

                    {/* Giant subtle year background */}
                    <span
                      aria-hidden="true"
                      className="pointer-events-none select-none absolute right-5 bottom-2 font-display font-extrabold text-6xl sm:text-7xl leading-none opacity-[0.07] text-[var(--accent-primary)]"
                    >
                      {(edu.year || "").split(/[–-]/).pop()?.trim()}
                    </span>

                    <div className="relative z-10 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="w-12 h-12 bg-[var(--accent-primary)] text-[var(--accent-ink)] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                          <GraduationCap size={24} />
                        </div>
                        <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-wider">
                          <span className="px-3 py-1 border border-[var(--accent-primary)] text-[var(--accent-primary)] font-bold">
                            {edu.year}
                          </span>
                          {edu.gpa && (
                            <span className="px-3 py-1 bg-[var(--accent-primary)] text-[var(--accent-ink)] font-bold inline-flex items-center gap-1">
                              <Award size={12} /> {edu.gpa}
                            </span>
                          )}
                        </div>
                      </div>

                      <div>
                        <h3 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)] leading-snug group-hover:text-[var(--accent-primary)] transition-colors">
                          {edu.degree}
                        </h3>
                        <p className="text-base sm:text-lg text-[var(--text-secondary)] font-medium mt-1.5">
                          {edu.school}
                        </p>
                      </div>
                    </div>

                    {edu.achievements?.filter(Boolean).length > 0 && (
                      <div className="relative z-10 pt-5 border-t border-[var(--border-subtle)] space-y-3">
                        <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--accent-primary)] font-bold">
                          Key Achievements &amp; Highlights
                        </p>
                        <div className="grid sm:grid-cols-2 gap-2.5">
                          {edu.achievements.filter(Boolean).map((ach, i) => (
                            <div
                              key={i}
                              className="flex items-start gap-2.5 p-3 border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]"
                            >
                              <CheckCircle2
                                size={15}
                                className="text-[var(--accent-primary)] shrink-0 mt-0.5"
                              />
                              <RichContent html={ach} className="text-xs sm:text-sm" />
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── 7. RESEARCH INTERESTS & PUBLICATIONS SECTION ────── */}
      <section
        id="research"
        className="border-t border-[var(--border-subtle)] max-w-7xl mx-auto px-4 sm:px-8 py-20 md:py-24 space-y-12"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[var(--accent-primary)] font-bold inline-flex items-center gap-2 mb-2">
              <FlaskConical size={14} /> 06 / Research &amp; Exploration
            </p>
            <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[var(--text-primary)]">
              Research Interests &amp; <span className="text-[var(--accent-primary)]">Works</span>
            </h2>
          </div>
          <Link
            href="/research"
            className="btn-accent inline-flex items-center gap-2 px-5 py-3 font-mono text-xs font-bold uppercase tracking-[0.14em] w-fit shrink-0"
          >
            Open Research Page <ArrowUpRight size={14} />
          </Link>
        </div>

        {/* Research Interests Grid */}
        {researchInterests.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {researchInterests.slice(0, 6).map((item, idx) => (
              <Reveal key={item.id} delay={idx * 45}>
                <div className="h-full p-6 border border-[var(--border-subtle)] border-l-2 border-l-[var(--accent-primary)] bg-[var(--bg-surface)] hover:border-[var(--accent-primary)] transition-colors space-y-3">
                  <span className="font-mono text-[10px] uppercase tracking-widest text-[var(--accent-primary)] font-bold">
                    Domain 0{idx + 1}
                  </span>
                  <h3 className="font-display text-xl font-bold text-[var(--text-primary)]">
                    {item.title}
                  </h3>
                  <p className="text-sm text-[var(--text-muted)] leading-relaxed">
                    {item.description}
                  </p>
                  {item.tags && item.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-2">
                      {item.tags.slice(0, 4).map((tag) => (
                        <span
                          key={tag}
                          className="px-2 py-0.5 border border-[var(--border-subtle)] font-mono text-[10px] text-[var(--text-secondary)]"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </Reveal>
            ))}
          </div>
        )}

        {/* Featured Research Works / Publications Preview */}
        {previewPapers.length > 0 ? (
          <div className="border-t border-[var(--border-subtle)] divide-y divide-[var(--border-subtle)]">
            {previewPapers.map((paper, idx) => (
              <div
                key={paper.id}
                className="py-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[var(--bg-surface-muted)] px-2 sm:px-4 -mx-2 sm:-mx-4 transition-colors"
              >
                <div className="space-y-1.5 max-w-3xl">
                  <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase tracking-widest">
                    <span className="text-[var(--accent-primary)] font-bold">
                      0{idx + 1}
                    </span>
                    <span className="px-2 py-0.5 border border-[var(--accent-primary)]/40 text-[var(--accent-primary)]">
                      {paper.status}
                    </span>
                    {paper.venue && (
                      <span className="text-[var(--text-muted)]">{paper.venue}</span>
                    )}
                    {paper.year && (
                      <span className="text-[var(--text-muted)]">&bull; {paper.year}</span>
                    )}
                  </div>
                  <h3 className="font-display text-xl sm:text-2xl font-bold text-[var(--text-primary)]">
                    {paper.title}
                  </h3>
                  {paper.authors && (
                    <p className="font-mono text-xs text-[var(--text-muted)]">{paper.authors}</p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3 shrink-0 font-mono text-xs">
                  {paper.paperUrl && (
                    <a
                      href={paper.paperUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3.5 py-2 border border-[var(--border-strong)] hover:border-[var(--accent-primary)] text-[var(--text-primary)] inline-flex items-center gap-1"
                    >
                      Paper <ArrowUpRight size={12} />
                    </a>
                  )}
                  <Link
                    href="/research"
                    className="text-[var(--accent-primary)] hover:opacity-80 inline-flex items-center gap-1"
                  >
                    Details &amp; Cite <ArrowRight size={13} />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        ) : (
          researchInterests.length === 0 && (
            <div className="border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <p className="text-sm text-[var(--text-muted)]">
                Research notes, publications, and ongoing academic works will be shared here soon.
              </p>
              <Link
                href="/research"
                className="font-mono text-xs uppercase tracking-wider text-[var(--accent-primary)] underline shrink-0"
              >
                Visit /research →
              </Link>
            </div>
          )
        )}
      </section>

      {/* ── 8. EXPERIENCE LEDGER ─────────────────────────────── */}
      {experiences.length > 0 && (
        <section
          id="experience"
          className="border-t border-[var(--border-subtle)] max-w-7xl mx-auto px-4 sm:px-8 py-20 md:py-24 space-y-8"
        >
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[var(--accent-primary)] mb-2">
                07 / Experience
              </p>
              <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[var(--text-primary)]">
                Career Ledger
              </h2>
            </div>
            <span className="font-mono text-[11px] text-[var(--text-muted)] hidden sm:inline">
              Click any row to expand
            </span>
          </div>

          <div className="border-t border-[var(--border-subtle)] divide-y divide-[var(--border-subtle)]">
            {experiences.map((exp) => {
              const isOpen = openExpId === exp.id;
              return (
                <div key={exp.id}>
                  <button
                    type="button"
                    onClick={() => setOpenExpId(isOpen ? null : exp.id)}
                    className="w-full py-6 grid grid-cols-12 items-center gap-4 text-left hover:bg-[var(--bg-surface-muted)] px-2 sm:px-4 -mx-2 sm:-mx-4 transition-colors"
                  >
                    <span className="col-span-12 sm:col-span-3 font-mono text-xs text-[var(--text-muted)]">
                      {exp.duration}
                    </span>
                    <span className="col-span-10 sm:col-span-5 font-display text-lg sm:text-2xl font-bold text-[var(--text-primary)]">
                      {exp.role}
                    </span>
                    <span className="hidden sm:block sm:col-span-3 text-sm text-[var(--accent-primary)] font-semibold truncate">
                      {exp.company}
                    </span>
                    <span className="col-span-2 sm:col-span-1 flex justify-end text-[var(--text-muted)]">
                      {isOpen ? <Minus size={18} /> : <Plus size={18} />}
                    </span>
                  </button>
                  {isOpen && (
                    <div className="pb-6 sm:grid sm:grid-cols-12 gap-4 animate-pop-in">
                      <div className="hidden sm:block sm:col-span-3" />
                      <div className="sm:col-span-8 space-y-2">
                        <p className="sm:hidden text-xs font-mono text-[var(--accent-primary)]">
                          {exp.company}
                        </p>
                        <RichContent html={exp.description} className="text-sm" />
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* ── 7. COMPACT INLINE CONTACT STUDIO ─────────────────── */}
      <section
        id="contact"
        className="border-t border-[var(--border-subtle)] max-w-7xl mx-auto px-4 sm:px-8 py-14 md:py-16"
      >
        <div className="relative border border-[var(--border-strong)] bg-[var(--bg-surface)] p-6 sm:p-8 space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 pb-5 border-b border-[var(--border-subtle)]">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-3 font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--text-muted)]">
                <span className="text-[var(--accent-primary)] font-bold">08 / Contact</span>
                <span>&bull;</span>
                <span>{data.replyTime || "Typical reply < 24h"}</span>
              </div>
              <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-[var(--text-primary)]">
                Let&apos;s build something together.
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {contactDetails.slice(0, 3).map((detail) => (
                <button
                  key={detail.id}
                  type="button"
                  onClick={() => copyText(detail.value, `inline-${detail.id}`)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[var(--border-subtle)] hover:border-[var(--accent-primary)] text-[11px] font-mono text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
                >
                  {getContactIcon(detail.icon)}
                  <span className="truncate max-w-[165px]">{detail.value}</span>
                  {copiedKey === `inline-${detail.id}` ? (
                    <Check size={11} className="text-emerald-400" />
                  ) : (
                    <Copy size={10} className="opacity-50" />
                  )}
                </button>
              ))}
              {socialItems.map(({ key, url, Icon, label }) => (
                <a
                  key={key}
                  href={url}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={label}
                  className="w-8 h-8 border border-[var(--border-subtle)] hover:border-[var(--accent-primary)] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--accent-primary)] transition-colors"
                >
                  <Icon size={13} />
                </a>
              ))}
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[10px] uppercase tracking-widest text-[var(--text-muted)] mr-1">
                Topic:
              </span>
              {CONTACT_TOPICS.map((topic) => (
                <button
                  key={topic}
                  type="button"
                  onClick={() => {
                    setSelectedTopic(topic);
                    focusContact(topic);
                  }}
                  className={`px-3 py-1 font-mono text-[11px] border transition-colors ${
                    selectedTopic === topic
                      ? "bg-[var(--accent-primary)] text-[var(--accent-ink)] border-[var(--accent-primary)] font-bold"
                      : "border-[var(--border-subtle)] text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {topic}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-end">
              <div className="md:col-span-3">
                <label className="block font-mono text-[10px] uppercase tracking-widest text-[var(--text-muted)] mb-1">
                  Name
                </label>
                <input
                  id="contact-name-input"
                  required
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Your name"
                  className="w-full bg-transparent border-b border-[var(--border-strong)] focus:border-[var(--accent-primary)] py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none transition-colors"
                />
              </div>

              <div className="md:col-span-3">
                <label className="block font-mono text-[10px] uppercase tracking-widest text-[var(--text-muted)] mb-1">
                  Email
                </label>
                <input
                  required
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="you@domain.com"
                  className="w-full bg-transparent border-b border-[var(--border-strong)] focus:border-[var(--accent-primary)] py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none transition-colors"
                />
              </div>

              <div className="md:col-span-4">
                <label className="block font-mono text-[10px] uppercase tracking-widest text-[var(--text-muted)] mb-1">
                  Message
                </label>
                <input
                  required
                  type="text"
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  placeholder="Briefly tell me about your idea..."
                  className="w-full bg-transparent border-b border-[var(--border-strong)] focus:border-[var(--accent-primary)] py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none transition-colors"
                />
              </div>

              <div className="md:col-span-2 relative flex md:justify-end">
                <MagneticButton className="w-full md:w-auto">
                  <button
                    type="submit"
                    disabled={formStatus === "sending"}
                    className={`w-full md:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 text-xs font-mono font-bold uppercase tracking-[0.14em] transition-all disabled:opacity-50 ${
                      formStatus === "success"
                        ? "bg-emerald-400 text-zinc-950"
                        : "btn-accent"
                    }`}
                  >
                    {formStatus === "sending" ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : formStatus === "success" ? (
                      <>
                        <CheckCircle2 size={14} /> Sent
                      </>
                    ) : (
                      <>
                        Send <Send size={13} />
                      </>
                    )}
                  </button>
                </MagneticButton>

                {burstId > 0 && formStatus === "success" && (
                  <div
                    key={burstId}
                    className="absolute left-1/2 top-1/2 pointer-events-none"
                    aria-hidden="true"
                  >
                    {BURST.map((b, i) => (
                      <span
                        key={i}
                        className="absolute w-2 h-2 rounded-full animate-burst"
                        style={
                          {
                            background: b.color,
                            "--tx": b.tx,
                            "--ty": b.ty,
                            "--rot": b.rot,
                          } as React.CSSProperties
                        }
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>

            {formStatus === "error" && errorMessage && (
              <p className="text-xs font-mono text-rose-400 flex items-center gap-1.5">
                <AlertCircle size={13} /> {errorMessage}
              </p>
            )}
            {formStatus === "success" && (
              <p className="text-xs font-mono text-emerald-400 flex items-center gap-1.5">
                <CheckCircle2 size={13} /> Message delivered! I&apos;ll get back to you shortly.
              </p>
            )}
          </form>
        </div>
      </section>

      {/* ── PROJECT QUICK-VIEW MODAL ──────────────────────── */}
      {selectedProject && (
        <div
          className="fixed inset-0 z-[85] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
          onClick={() => setSelectedProject(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="relative w-full max-w-2xl max-h-[90dvh] overflow-y-auto border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl animate-pop-in"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelectedProject(null)}
              className="absolute top-4 right-4 z-10 w-9 h-9 bg-black/70 hover:bg-black text-white flex items-center justify-center"
              aria-label="Close modal"
            >
              <X size={17} />
            </button>

            {selectedProject.imageUrl && (
              <div className="relative h-56 sm:h-72 w-full bg-[var(--bg-surface-elevated)]">
                <Image
                  src={selectedProject.imageUrl}
                  alt={selectedProject.title}
                  fill
                  className="object-cover"
                  sizes="(max-width: 768px) 100vw, 700px"
                />
              </div>
            )}

            <div className="p-6 sm:p-8 space-y-5">
              <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-widest">
                <span className="px-2 py-0.5 border border-[var(--border-strong)] text-[var(--accent-primary)]">
                  {selectedProject.category}
                </span>
                {selectedProject.featured && (
                  <span className="px-2 py-0.5 border border-[var(--border-subtle)] text-[var(--text-muted)]">
                    Featured
                  </span>
                )}
              </div>

              <h3 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
                {selectedProject.title}
              </h3>

              <RichContent html={selectedProject.description} />

              {selectedProject.techStack && selectedProject.techStack.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {selectedProject.techStack.map((tech) => (
                    <span
                      key={tech}
                      className="px-2.5 py-1 border border-[var(--border-subtle)] font-mono text-[11px] text-[var(--text-secondary)]"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-[var(--border-subtle)]">
                {selectedProject.link && (
                  <a
                    href={selectedProject.link}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-accent inline-flex items-center gap-2 px-5 py-2.5 text-xs font-mono font-bold uppercase tracking-wider"
                  >
                    Live Preview <ExternalLink size={14} />
                  </a>
                )}
                {selectedProject.repoUrl && (
                  <a
                    href={selectedProject.repoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-2.5 border border-[var(--border-strong)] text-xs font-mono uppercase tracking-wider text-[var(--text-primary)]"
                  >
                    <Github size={14} /> Code
                  </a>
                )}
                {selectedProject.videoUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      const url = selectedProject.videoUrl;
                      setSelectedProject(null);
                      setActiveVideo(url);
                    }}
                    className="inline-flex items-center gap-2 px-5 py-2.5 border border-[var(--border-subtle)] text-xs font-mono uppercase tracking-wider text-[var(--text-secondary)]"
                  >
                    <Play size={14} /> Video
                  </button>
                )}
                <Link
                  href="/projects"
                  className="text-xs font-mono text-[var(--text-muted)] hover:text-[var(--accent-primary)] ml-auto"
                >
                  All projects →
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── VIDEO MODAL ───────────────────────────────────── */}
      {activeVideo && (
        <div
          className="fixed inset-0 z-[95] flex items-center justify-center p-4 bg-black/92 backdrop-blur-md"
          onClick={() => setActiveVideo(null)}
        >
          <div
            className="relative w-full max-w-5xl aspect-video bg-black border border-white/15 overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setActiveVideo(null)}
              className="absolute top-4 right-4 z-10 w-10 h-10 bg-white/15 hover:bg-white/25 text-white flex items-center justify-center"
              aria-label="Close video"
            >
              <X size={20} />
            </button>
            {getYoutubeId(activeVideo) ? (
              <iframe
                className="w-full h-full"
                src={`https://www.youtube.com/embed/${getYoutubeId(activeVideo)}?autoplay=1`}
                title="Project video player"
                frameBorder="0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            ) : (
              <video className="w-full h-full" src={activeVideo} controls autoPlay>
                Your browser does not support the video tag.
              </video>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default HomeComponent;
