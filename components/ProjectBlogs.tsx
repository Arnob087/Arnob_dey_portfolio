"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Play,
  ExternalLink,
  Calendar,
  ArrowUpRight,
  Award,
  ShieldCheck,
  X,
  FolderOpen,
  Search,
  LayoutGrid,
  List,
  ArrowLeft,
  BookOpen,
  Github,
} from "lucide-react";
import { PortfolioData, Project, Certification } from "@/types";
import RichContent from "./RichContent";
import SpotlightCard from "./SpotlightCard";
import Reveal from "./Reveal";

interface Props {
  data: PortfolioData;
}

const getYoutubeId = (url: string): string | null => {
  const match = url.match(
    /^.*(youtu\.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/
  );
  return match && match[2].length === 11 ? match[2] : null;
};

const getThumb = (url: string): string => {
  const id = getYoutubeId(url);
  return id
    ? `https://img.youtube.com/vi/${id}/maxresdefault.jpg`
    : "https://images.unsplash.com/photo-1611162617474-5b21e879e113?auto=format&fit=crop&q=80&w=800";
};

const ProjectsBlogs: React.FC<Props> = ({ data }) => {
  const [filter, setFilter] = useState<"all" | "web" | "mobile" | "ai">("all");
  const [query, setQuery] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [activeVideo, setActiveVideo] = useState<string | null>(null);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [selectedCert, setSelectedCert] = useState<Certification | null>(null);

  const projects = useMemo(() => data.projects || [], [data.projects]);
  const blogs = data.blogs || [];
  const certifications = data.certifications || [];

  const counts = useMemo(
    () => ({
      all: projects.length,
      web: projects.filter((p) => p.category === "web").length,
      mobile: projects.filter((p) => p.category === "mobile").length,
      ai: projects.filter((p) => p.category === "ai").length,
    }),
    [projects]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return projects.filter((p) => {
      const catMatch = filter === "all" || p.category === filter;
      const textMatch =
        !q ||
        p.title.toLowerCase().includes(q) ||
        (p.description || "").toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        (p.techStack || []).some((t) => t.toLowerCase().includes(q));
      return catMatch && textMatch;
    });
  }, [projects, filter, query]);

  const projectVideos = projects.filter((p) => p.videoUrl);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 md:py-16 space-y-24">
      {/* Header */}
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-mono text-[var(--text-muted)] hover:text-[var(--accent-primary)] transition-colors"
          >
            <ArrowLeft size={14} /> Back to Home
          </Link>
          <Link
            href="/blogs"
            className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[var(--accent-primary)] hover:opacity-80"
          >
            <BookOpen size={14} /> Open Blogs Page <ArrowUpRight size={13} />
          </Link>
        </div>
        <div className="max-w-3xl space-y-4">
          <p className="font-mono text-xs uppercase tracking-[0.22em] text-[var(--accent-primary)]">
            Archive &amp; Proof of Work
          </p>
          <h1 className="font-display text-4xl sm:text-5xl md:text-6xl font-bold text-[var(--text-primary)] leading-tight">
            Works &amp; <span className="text-gradient">Credentials</span>
          </h1>
          <p className="text-base sm:text-lg text-[var(--text-secondary)] leading-relaxed">
            Explore my shipped projects, video walkthroughs, technical writings, and verified industry certifications.
          </p>
        </div>
      </div>

      {/* ── PROJECTS SECTION ──────────────────────────────── */}
      {projects.length > 0 && (
        <section className="space-y-8">
          {/* Controls Bar */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-3 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
            {/* Category Filter Pills */}
            <div className="flex flex-wrap gap-1.5">
              {(["all", "web", "mobile", "ai"] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setFilter(cat)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold uppercase tracking-wider flex items-center gap-2 transition-all ${
                    filter === cat
                      ? "bg-[var(--accent-primary-solid)] text-[var(--accent-ink)] font-bold"
                      : "text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]"
                  }`}
                >
                  {cat}
                  <span
                    className={`font-mono text-[10px] px-1.5 py-0.5 rounded-md ${
                      filter === cat ? "bg-white/20" : "bg-[var(--bg-surface-muted)]"
                    }`}
                  >
                    {counts[cat]}
                  </span>
                </button>
              ))}
            </div>

            {/* Search + View Toggle */}
            <div className="flex items-center gap-2">
              <div className="relative flex-1 lg:w-64">
                <Search
                  size={15}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
                />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search projects..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] focus:border-[var(--accent-primary)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none transition-all"
                />
              </div>
              <div className="hidden sm:flex items-center p-1 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)]">
                <button
                  type="button"
                  onClick={() => setViewMode("grid")}
                  className={`p-1.5 rounded-lg transition-colors ${
                    viewMode === "grid"
                      ? "bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-sm"
                      : "text-[var(--text-muted)]"
                  }`}
                  aria-label="Grid view"
                >
                  <LayoutGrid size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("list")}
                  className={`p-1.5 rounded-lg transition-colors ${
                    viewMode === "list"
                      ? "bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-sm"
                      : "text-[var(--text-muted)]"
                  }`}
                  aria-label="List view"
                >
                  <List size={15} />
                </button>
              </div>
            </div>
          </div>

          {filtered.length > 0 ? (
            <div
              className={
                viewMode === "grid"
                  ? "grid grid-cols-1 md:grid-cols-2 gap-6"
                  : "space-y-5"
              }
            >
              {filtered.map((project, idx) => (
                <Reveal key={project.id} delay={idx * 45}>
                  <SpotlightCard
                    className={`rounded-3xl h-full group flex flex-col ${
                      viewMode === "list" ? "md:flex-row" : ""
                    }`}
                  >
                    <div
                      onClick={() => setSelectedProject(project)}
                      className={`relative overflow-hidden cursor-pointer bg-[var(--bg-surface-elevated)] shrink-0 ${
                        viewMode === "list" ? "h-52 md:h-auto md:w-72" : "h-56"
                      }`}
                    >
                      {project.imageUrl ? (
                        <Image
                          src={project.imageUrl}
                          alt={project.title}
                          fill
                          sizes="(max-width: 768px) 100vw, 50vw"
                          className="object-cover transition-transform duration-700 group-hover:scale-105"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center min-h-[12rem]">
                          <FolderOpen size={44} className="text-[var(--text-muted)] opacity-30" />
                        </div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                      <div className="absolute top-3.5 left-3.5 flex gap-2">
                        <span className="px-2.5 py-1 rounded-lg bg-black/55 backdrop-blur border border-white/15 text-[10px] font-mono uppercase tracking-widest text-white">
                          {project.category}
                        </span>
                        {project.featured && (
                          <span className="px-2.5 py-1 rounded-lg bg-indigo-500/85 backdrop-blur text-[10px] font-mono uppercase tracking-widest text-white">
                            Featured
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="p-6 flex-1 flex flex-col min-w-0">
                      <h3
                        onClick={() => setSelectedProject(project)}
                        className="font-display text-xl font-bold text-[var(--text-primary)] mb-2 cursor-pointer group-hover:text-[var(--accent-primary)] transition-colors"
                      >
                        {project.title}
                      </h3>

                      <div className="text-sm text-[var(--text-muted)] line-clamp-3 mb-4 flex-1 min-w-0">
                        <RichContent html={project.description} />
                      </div>

                      {project.techStack && project.techStack.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mb-4">
                          {project.techStack.slice(0, 5).map((tech) => (
                            <span
                              key={tech}
                              className="px-2 py-0.5 rounded-md bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-[10px] font-mono text-[var(--text-secondary)]"
                            >
                              {tech}
                            </span>
                          ))}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[var(--border-subtle)] mt-auto">
                        <div className="flex items-center gap-4">
                          {project.link && (
                            <a
                              href={project.link}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-primary)] hover:opacity-80 transition-opacity"
                            >
                              Live Preview <ExternalLink size={13} />
                            </a>
                          )}
                          {project.repoUrl && (
                            <a
                              href={project.repoUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
                            >
                              <Github size={13} /> Code
                            </a>
                          )}
                          {project.videoUrl && (
                            <button
                              type="button"
                              onClick={() => setActiveVideo(project.videoUrl)}
                              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--accent-secondary)] transition-colors"
                            >
                              <Play size={13} /> Watch
                            </button>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelectedProject(project)}
                          className="text-xs font-mono text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                        >
                          Read more →
                        </button>
                      </div>
                    </div>
                  </SpotlightCard>
                </Reveal>
              ))}
            </div>
          ) : (
            <SpotlightCard className="rounded-3xl py-16 text-center space-y-3">
              <FolderOpen size={40} className="mx-auto text-[var(--text-muted)] opacity-50" />
              <p className="text-sm text-[var(--text-secondary)] font-medium">
                No projects match your current filter.
              </p>
              <button
                type="button"
                onClick={() => {
                  setFilter("all");
                  setQuery("");
                }}
                className="text-xs font-mono text-[var(--accent-primary)] underline"
              >
                Reset filters
              </button>
            </SpotlightCard>
          )}
        </section>
      )}

      {/* ── PROJECT VIDEOS ────────────────────────────────── */}
      {projectVideos.length > 0 && (
        <section className="space-y-8">
          <Reveal>
            <p className="font-mono text-xs uppercase tracking-[0.22em] text-[var(--accent-secondary)] mb-2">
              Walkthroughs
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[var(--text-primary)]">
              Project <span className="text-gradient">Demos</span>
            </h2>
          </Reveal>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {projectVideos.map((p, idx) => (
              <Reveal key={p.id} delay={idx * 60}>
                <SpotlightCard
                  onClick={() => setActiveVideo(p.videoUrl)}
                  className="rounded-3xl p-3 cursor-pointer group"
                >
                  <div className="relative aspect-video rounded-2xl overflow-hidden bg-black">
                    <Image
                      src={getThumb(p.videoUrl)}
                      alt={`${p.title} thumbnail`}
                      fill
                      className="object-cover opacity-75 group-hover:scale-105 group-hover:opacity-95 transition-all duration-500"
                      sizes="(max-width: 640px) 100vw, 33vw"
                    />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="w-13 h-13 rounded-full bg-[var(--accent-primary-solid)] text-[var(--accent-ink)] flex items-center justify-center shadow-2xl group-hover:scale-110 transition-transform">
                        <Play fill="currentColor" size={18} className="ml-0.5" />
                      </div>
                    </div>
                  </div>
                  <div className="p-3 pt-4">
                    <h3 className="font-display font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors line-clamp-1">
                      {p.title}
                    </h3>
                    <p className="font-mono text-[11px] text-[var(--text-muted)] mt-0.5">
                      Video Walkthrough
                    </p>
                  </div>
                </SpotlightCard>
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {/* ── BLOGS / WRITINGS ──────────────────────────────── */}
      {blogs.length > 0 && (
        <section id="writings" className="space-y-8">
          <Reveal>
            <p className="font-mono text-xs uppercase tracking-[0.22em] text-[var(--accent-tertiary)] mb-2">
              Articles
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[var(--text-primary)]">
              Technical <span className="text-gradient">Writings</span>
            </h2>
          </Reveal>

          <div className="space-y-5">
            {blogs.map((blog, idx) => (
              <Reveal key={blog.id} delay={idx * 50}>
                <SpotlightCard className="rounded-3xl p-4 sm:p-5 group">
                  <div className="flex flex-col md:flex-row gap-6">
                    {blog.imageUrl && (
                      <div className="md:w-72 h-48 md:h-auto rounded-2xl overflow-hidden relative shrink-0 bg-[var(--bg-surface-elevated)]">
                        <Image
                          src={blog.imageUrl}
                          alt={blog.title}
                          fill
                          className="object-cover group-hover:scale-105 transition-transform duration-500"
                          sizes="(max-width: 768px) 100vw, 300px"
                        />
                      </div>
                    )}
                    <div className="flex-1 flex flex-col justify-center py-1 min-w-0">
                      <div className="flex items-center gap-2 text-xs font-mono text-[var(--text-muted)] mb-2.5">
                        <Calendar size={13} className="text-[var(--accent-tertiary)]" />
                        <span>{blog.date}</span>
                      </div>
                      <h3 className="font-display text-xl sm:text-2xl font-bold text-[var(--text-primary)] mb-2.5 group-hover:text-[var(--accent-primary)] transition-colors leading-snug">
                        {blog.title}
                      </h3>
                      <div className="text-sm text-[var(--text-muted)] line-clamp-3 mb-5">
                        <RichContent html={blog.excerpt} />
                      </div>
                      {blog.link ? (
                        <a
                          href={blog.link}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--accent-primary)] hover:opacity-80 w-fit"
                        >
                          <BookOpen size={14} /> Read Article <ArrowUpRight size={14} />
                        </a>
                      ) : null}
                    </div>
                  </div>
                </SpotlightCard>
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {/* ── CERTIFICATIONS ────────────────────────────────── */}
      {certifications.length > 0 && (
        <section className="space-y-8 pb-8">
          <Reveal className="text-center max-w-2xl mx-auto">
            <p className="font-mono text-xs uppercase tracking-[0.22em] text-[var(--accent-primary)] mb-2">
              Credentials
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[var(--text-primary)]">
              Professional <span className="text-gradient">Certifications</span>
            </h2>
          </Reveal>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {certifications.map((cert, idx) => (
              <Reveal key={cert.id} delay={idx * 45}>
                <SpotlightCard className="rounded-3xl p-5 h-full flex flex-col items-center text-center group">
                  <div
                    onClick={() => cert.imageUrl && setSelectedCert(cert)}
                    className={`w-full aspect-square rounded-2xl overflow-hidden mb-5 bg-[var(--bg-surface-elevated)] border border-[var(--border-subtle)] flex items-center justify-center relative ${
                      cert.imageUrl ? "cursor-pointer" : ""
                    }`}
                  >
                    {cert.imageUrl ? (
                      <Image
                        src={cert.imageUrl}
                        alt={cert.title}
                        fill
                        className="object-contain p-3 group-hover:scale-105 transition-transform duration-500"
                        sizes="(max-width: 640px) 100vw, 25vw"
                      />
                    ) : (
                      <Award size={44} className="text-[var(--text-muted)] opacity-35" />
                    )}
                  </div>
                  <h3 className="font-display font-bold text-[var(--text-primary)] text-sm sm:text-base leading-snug mb-1.5">
                    {cert.title}
                  </h3>
                  <p className="text-xs font-semibold text-[var(--accent-primary)] mb-0.5">
                    {cert.issuer}
                  </p>
                  <p className="font-mono text-[11px] text-[var(--text-muted)] mb-5">
                    {cert.date}
                  </p>
                  {cert.link && (
                    <a
                      href={cert.link}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-auto w-full py-2.5 px-4 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] hover:border-[var(--accent-primary)]/50 hover:text-[var(--accent-primary)] text-xs font-semibold text-[var(--text-secondary)] transition-all inline-flex items-center justify-center gap-2"
                    >
                      <ShieldCheck size={14} /> Verify Credential
                    </a>
                  )}
                </SpotlightCard>
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {/* ── PROJECT QUICK-VIEW MODAL ──────────────────────── */}
      {selectedProject && (
        <div
          className="fixed inset-0 z-[85] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
          onClick={() => setSelectedProject(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="relative w-full max-w-2xl max-h-[90dvh] overflow-y-auto rounded-3xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl animate-pop-in"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelectedProject(null)}
              className="absolute top-4 right-4 z-10 w-9 h-9 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center"
              aria-label="Close modal"
            >
              <X size={18} />
            </button>
            {selectedProject.imageUrl && (
              <div className="relative h-60 sm:h-72 w-full bg-[var(--bg-surface-elevated)]">
                <Image
                  src={selectedProject.imageUrl}
                  alt={selectedProject.title}
                  fill
                  className="object-cover"
                  sizes="(max-width: 768px) 100vw, 700px"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[var(--bg-surface)] via-transparent to-transparent" />
              </div>
            )}
            <div className="p-6 sm:p-8 space-y-5">
              <span className="inline-block px-2.5 py-1 rounded-lg bg-[var(--accent-primary-solid)]/15 border border-[var(--accent-primary)]/30 text-[10px] font-mono uppercase tracking-widest text-[var(--accent-primary)]">
                {selectedProject.category}
              </span>
              <h3 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
                {selectedProject.title}
              </h3>
              <RichContent html={selectedProject.description} />
              {selectedProject.techStack && selectedProject.techStack.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {selectedProject.techStack.map((tech) => (
                    <span
                      key={tech}
                      className="px-2.5 py-1 rounded-lg bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] text-xs font-mono text-[var(--text-secondary)]"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              )}
              <div className="flex flex-wrap gap-3 pt-4 border-t border-[var(--border-subtle)]">
                {selectedProject.link && (
                  <a
                    href={selectedProject.link}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-premium inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-white text-sm font-semibold"
                  >
                    Live Preview <ExternalLink size={15} />
                  </a>
                )}
                {selectedProject.repoUrl && (
                  <a
                    href={selectedProject.repoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-strong)] text-[var(--text-primary)] text-sm font-semibold"
                  >
                    <Github size={15} /> Source Code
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
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-strong)] text-[var(--text-primary)] text-sm font-semibold"
                  >
                    <Play size={15} /> Watch Video
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── CERTIFICATE PREVIEW MODAL ─────────────────────── */}
      {selectedCert && (
        <div
          className="fixed inset-0 z-[85] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
          onClick={() => setSelectedCert(null)}
        >
          <div
            className="relative max-w-3xl w-full rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-strong)] p-4 sm:p-6 animate-pop-in space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="font-display font-bold text-lg text-[var(--text-primary)]">
                  {selectedCert.title}
                </h3>
                <p className="text-xs text-[var(--text-muted)] font-mono">
                  {selectedCert.issuer} &bull; {selectedCert.date}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCert(null)}
                className="w-8 h-8 rounded-full bg-[var(--bg-surface-muted)] flex items-center justify-center text-[var(--text-primary)]"
                aria-label="Close certificate preview"
              >
                <X size={16} />
              </button>
            </div>
            <div className="relative w-full aspect-[4/3] rounded-2xl overflow-hidden bg-[var(--bg-surface-elevated)]">
              <Image
                src={selectedCert.imageUrl}
                alt={selectedCert.title}
                fill
                className="object-contain p-2"
                sizes="(max-width: 768px) 100vw, 800px"
              />
            </div>
            {selectedCert.link && (
              <a
                href={selectedCert.link}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 btn-accent text-xs font-mono font-bold uppercase tracking-wider"
              >
                <ShieldCheck size={14} /> Verify Online
              </a>
            )}
          </div>
        </div>
      )}

      {/* ── VIDEO MODAL ───────────────────────────────────── */}
      {activeVideo && (
        <div
          className="fixed inset-0 z-[95] flex items-center justify-center p-4 bg-black/90 backdrop-blur-md"
          onClick={() => setActiveVideo(null)}
        >
          <div
            className="relative w-full max-w-5xl aspect-video bg-black rounded-2xl overflow-hidden shadow-2xl border border-white/10"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setActiveVideo(null)}
              className="absolute top-4 right-4 z-10 w-10 h-10 rounded-full bg-white/15 hover:bg-indigo-600 text-white flex items-center justify-center transition-colors"
              aria-label="Close video"
            >
              <X size={20} />
            </button>
            {getYoutubeId(activeVideo) ? (
              <iframe
                className="w-full h-full"
                src={`https://www.youtube.com/embed/${getYoutubeId(activeVideo)}?autoplay=1`}
                title="YouTube video player"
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

export default ProjectsBlogs;
