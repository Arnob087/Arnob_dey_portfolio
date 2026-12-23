"use client";

import React, { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  Check,
  Code2,
  Copy,
  FileText,
  FlaskConical,
  Quote,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { PortfolioData, ResearchPaper, ResearchStatus } from "@/types";
import RichContent from "./RichContent";
import Reveal from "./Reveal";
import SpotlightCard from "./SpotlightCard";

interface ResearchPageProps {
  data: PortfolioData;
}

const STATUS_OPTIONS: Array<"All" | ResearchStatus> = [
  "All",
  "Published",
  "Under Review",
  "Preprint",
  "Ongoing",
  "Thesis",
];

function getStatusClass(status: ResearchStatus): string {
  switch (status) {
    case "Published":
      return "bg-emerald-500/15 border-emerald-500/40 text-emerald-400";
    case "Under Review":
      return "bg-amber-500/15 border-amber-500/40 text-amber-400";
    case "Preprint":
      return "bg-cyan-500/15 border-cyan-500/40 text-cyan-400";
    case "Thesis":
      return "bg-violet-500/15 border-violet-500/40 text-violet-400";
    default:
      return "bg-[var(--accent-primary)]/15 border-[var(--accent-primary)]/40 text-[var(--accent-primary)]";
  }
}

function buildBibTeX(paper: ResearchPaper): string {
  const keyAuthor = (paper.authors || "author").split(/[\s,]+/)[0]?.toLowerCase() || "ref";
  const key = `${keyAuthor}${paper.year || "2025"}`;
  const entryType =
    paper.status === "Thesis"
      ? "mastersthesis"
      : paper.venue?.toLowerCase().includes("journal")
      ? "article"
      : "inproceedings";

  return `@${entryType}{${key},
  title={${paper.title}},
  author={${paper.authors || "Unknown"}},
  ${entryType === "article" ? "journal" : entryType === "mastersthesis" ? "school" : "booktitle"}={${paper.venue || "Preprint"}},
  year={${paper.year || new Date().getFullYear()}}${paper.doi ? `,\n  doi={${paper.doi}}` : ""}${paper.paperUrl ? `,\n  url={${paper.paperUrl}}` : ""}
}`;
}

const ResearchPage: React.FC<ResearchPageProps> = ({ data }) => {
  const interests = useMemo(() => data.researchInterests || [], [data.researchInterests]);
  const papers = useMemo(() => data.researchPapers || [], [data.researchPapers]);

  const [statusFilter, setStatusFilter] = useState<"All" | ResearchStatus>("All");
  const [query, setQuery] = useState("");
  const [activePaper, setActivePaper] = useState<ResearchPaper | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const counts = useMemo(() => {
    const map: Record<string, number> = { All: papers.length };
    for (const s of STATUS_OPTIONS) {
      if (s !== "All") map[s] = papers.filter((p) => p.status === s).length;
    }
    return map;
  }, [papers]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return papers.filter((p) => {
      const sMatch = statusFilter === "All" || p.status === statusFilter;
      const qMatch =
        !q ||
        p.title.toLowerCase().includes(q) ||
        (p.authors || "").toLowerCase().includes(q) ||
        (p.venue || "").toLowerCase().includes(q) ||
        (p.abstract || "").toLowerCase().includes(q) ||
        (p.tags || []).some((t) => t.toLowerCase().includes(q));
      return sMatch && qMatch;
    });
  }, [papers, statusFilter, query]);

  const copyCitation = (paper: ResearchPaper) => {
    navigator.clipboard?.writeText(buildBibTeX(paper));
    setCopiedId(paper.id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActivePaper(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-8 py-10 md:py-16 space-y-20">
      {/* Header */}
      <div className="space-y-8 border-b border-[var(--border-subtle)] pb-12">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link
            href="/#research"
            className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.16em] text-[var(--text-muted)] hover:text-[var(--accent-primary)] transition-colors"
          >
            <ArrowLeft size={14} /> Back to Portfolio
          </Link>
          <div className="flex items-center gap-4 font-mono text-xs uppercase tracking-wider">
            <Link href="/projects" className="text-[var(--text-muted)] hover:text-[var(--accent-primary)]">
              Projects
            </Link>
            <Link href="/blogs" className="text-[var(--text-muted)] hover:text-[var(--accent-primary)]">
              Blogs
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
          <div className="lg:col-span-8 space-y-4">
            <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-[var(--accent-primary)] flex items-center gap-2 font-bold">
              <FlaskConical size={14} /> Academic &amp; Applied Exploration
            </p>
            <h1 className="font-display text-4xl sm:text-6xl md:text-7xl font-bold tracking-tight text-[var(--text-primary)] leading-[0.96]">
              Research &amp; <span className="text-[var(--accent-primary)]">Publications</span>
            </h1>
            <p className="text-base sm:text-lg text-[var(--text-secondary)] max-w-2xl leading-relaxed">
              Areas of curiosity, ongoing experiments, thesis work, and peer-reviewed publications by {data.name}.
            </p>
          </div>

          <div className="lg:col-span-4 grid grid-cols-3 gap-2 sm:gap-3 font-mono">
            <div className="p-3 sm:p-4 border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
              <p className="font-display text-xl sm:text-3xl font-bold text-[var(--accent-primary)]">
                {String(interests.length).padStart(2, "0")}
              </p>
              <p className="text-[9px] sm:text-[10px] uppercase tracking-wider text-[var(--text-muted)] mt-1">
                Interests
              </p>
            </div>
            <div className="p-3 sm:p-4 border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
              <p className="font-display text-xl sm:text-3xl font-bold text-[var(--text-primary)]">
                {String(papers.length).padStart(2, "0")}
              </p>
              <p className="text-[9px] sm:text-[10px] uppercase tracking-wider text-[var(--text-muted)] mt-1">
                Works
              </p>
            </div>
            <div className="p-3 sm:p-4 border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
              <p className="font-display text-xl sm:text-3xl font-bold text-emerald-400">
                {String(counts.Published || 0).padStart(2, "0")}
              </p>
              <p className="text-[9px] sm:text-[10px] uppercase tracking-wider text-[var(--text-muted)] mt-1">
                Published
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Research Interests */}
      <section className="space-y-8">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[var(--accent-primary)] mb-2">
            01 / Focus Domains
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-[var(--text-primary)]">
            Research Interests
          </h2>
        </div>

        {interests.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {interests.map((item, idx) => (
              <Reveal key={item.id} delay={idx * 50}>
                <SpotlightCard className="p-6 sm:p-7 h-full flex flex-col gap-4 border-l-2 border-l-[var(--accent-primary)]">
                  <div className="flex items-center justify-between font-mono text-xs text-[var(--accent-primary)]">
                    <span>Area {String(idx + 1).padStart(2, "0")}</span>
                    <Sparkles size={14} />
                  </div>
                  <h3 className="font-display text-xl sm:text-2xl font-bold text-[var(--text-primary)] leading-snug">
                    {item.title}
                  </h3>
                  <p className="text-sm text-[var(--text-secondary)] leading-relaxed flex-1">
                    {item.description}
                  </p>
                  {item.tags && item.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-3 border-t border-[var(--border-subtle)]">
                      {item.tags.map((tag) => (
                        <span
                          key={tag}
                          className="px-2 py-0.5 border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] font-mono text-[10px] text-[var(--text-muted)]"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </SpotlightCard>
              </Reveal>
            ))}
          </div>
        ) : (
          <div className="border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-10 text-sm text-[var(--text-muted)]">
            Research focus areas and ongoing topics will be updated here soon.
          </div>
        )}
      </section>

      {/* Research Works & Publications */}
      <section className="space-y-8 pb-12">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[var(--accent-primary)] mb-2">
              02 / Papers, Thesis &amp; Ongoing Work
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[var(--text-primary)]">
              Research Archive
            </h2>
          </div>

          <div className="relative w-full lg:w-72">
            <Search
              size={15}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search title, author, venue..."
              className="w-full pl-10 pr-4 py-2.5 bg-[var(--bg-surface)] border border-[var(--border-subtle)] focus:border-[var(--accent-primary)] text-xs font-mono text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none"
            />
          </div>
        </div>

        {/* Status Filter Pills */}
        {papers.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {STATUS_OPTIONS.map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`px-3.5 py-2 font-mono text-[11px] uppercase tracking-wider border inline-flex items-center gap-2 transition-colors ${
                  statusFilter === status
                    ? "bg-[var(--accent-primary)] text-[var(--accent-ink)] border-[var(--accent-primary)] font-bold"
                    : "border-[var(--border-subtle)] text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                }`}
              >
                {status}
                <span className="opacity-70">{counts[status] || 0}</span>
              </button>
            ))}
          </div>
        )}

        {filtered.length > 0 ? (
          <div className="space-y-6">
            {filtered.map((paper, idx) => (
              <Reveal key={paper.id} delay={idx * 45}>
                <SpotlightCard className="p-0">
                  <div className="grid grid-cols-1 lg:grid-cols-12">
                    {paper.imageUrl && (
                      <div
                        onClick={() => setActivePaper(paper)}
                        className="lg:col-span-4 relative min-h-[220px] bg-[var(--bg-surface-elevated)] border-b lg:border-b-0 lg:border-r border-[var(--border-subtle)] cursor-pointer overflow-hidden group"
                      >
                        <Image
                          src={paper.imageUrl}
                          alt={paper.title}
                          fill
                          sizes="(max-width: 1024px) 100vw, 33vw"
                          className="object-cover transition-transform duration-700 group-hover:scale-105"
                        />
                      </div>
                    )}

                    <div
                      className={`${
                        paper.imageUrl ? "lg:col-span-8" : "lg:col-span-12"
                      } p-6 sm:p-8 flex flex-col justify-between gap-5`}
                    >
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center gap-2.5 font-mono text-[10px] uppercase tracking-widest">
                          <span
                            className={`px-2.5 py-1 border font-bold ${getStatusClass(
                              paper.status
                            )}`}
                          >
                            {paper.status}
                          </span>
                          {paper.year && (
                            <span className="text-[var(--text-muted)]">{paper.year}</span>
                          )}
                          {paper.venue && (
                            <>
                              <span className="text-[var(--text-muted)]">&bull;</span>
                              <span className="text-[var(--text-secondary)]">{paper.venue}</span>
                            </>
                          )}
                          {paper.featured && (
                            <span className="px-2 py-0.5 bg-[var(--accent-primary)] text-[var(--accent-ink)] font-bold">
                              Featured
                            </span>
                          )}
                        </div>

                        <h3
                          onClick={() => setActivePaper(paper)}
                          className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)] hover:text-[var(--accent-primary)] cursor-pointer transition-colors leading-snug"
                        >
                          {paper.title}
                        </h3>

                        {paper.authors && (
                          <p className="text-xs font-mono text-[var(--text-muted)]">
                            {paper.authors}
                          </p>
                        )}

                        <div className="text-sm text-[var(--text-secondary)] line-clamp-3 leading-relaxed">
                          <RichContent html={paper.abstract} />
                        </div>

                        {paper.tags && paper.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {paper.tags.map((t) => (
                              <span
                                key={t}
                                className="px-2 py-0.5 border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] font-mono text-[10px] text-[var(--text-muted)]"
                              >
                                {t}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="pt-4 border-t border-[var(--border-subtle)] flex flex-wrap items-center gap-3">
                        <button
                          type="button"
                          onClick={() => setActivePaper(paper)}
                          className="btn-accent inline-flex items-center gap-1.5 px-4 py-2 font-mono text-[11px] font-bold uppercase tracking-wider"
                        >
                          <BookOpen size={13} /> Read Abstract
                        </button>

                        {paper.paperUrl && (
                          <a
                            href={paper.paperUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 px-4 py-2 border border-[var(--border-strong)] hover:border-[var(--accent-primary)] font-mono text-[11px] uppercase tracking-wider text-[var(--text-primary)] transition-colors"
                          >
                            <FileText size={13} /> Paper <ArrowUpRight size={12} />
                          </a>
                        )}

                        {paper.codeUrl && (
                          <a
                            href={paper.codeUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 px-4 py-2 border border-[var(--border-subtle)] hover:border-[var(--accent-primary)] font-mono text-[11px] uppercase tracking-wider text-[var(--text-secondary)] transition-colors"
                          >
                            <Code2 size={13} /> Code
                          </a>
                        )}

                        <button
                          type="button"
                          onClick={() => copyCitation(paper)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[var(--border-subtle)] hover:border-[var(--accent-primary)] font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)] hover:text-[var(--text-primary)] ml-auto transition-colors"
                        >
                          {copiedId === paper.id ? (
                            <>
                              <Check size={13} className="text-emerald-400" /> Copied BibTeX
                            </>
                          ) : (
                            <>
                              <Quote size={13} /> Cite (BibTeX)
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </SpotlightCard>
              </Reveal>
            ))}
          </div>
        ) : (
          <div className="border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-16 text-center space-y-3">
            <FlaskConical size={40} className="mx-auto text-[var(--text-muted)] opacity-40" />
            <p className="text-sm text-[var(--text-secondary)]">
              {papers.length === 0
                ? "Publications and working manuscripts will be published here soon."
                : "No research works match your current filter."}
            </p>
            {(query || statusFilter !== "All") && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setStatusFilter("All");
                }}
                className="font-mono text-xs text-[var(--accent-primary)] underline"
              >
                Reset filters
              </button>
            )}
          </div>
        )}
      </section>

      {/* Abstract & Citation Reader Modal */}
      {activePaper && (
        <div
          className="fixed inset-0 z-[95] flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-sm"
          onClick={() => setActivePaper(null)}
          role="dialog"
          aria-modal="true"
        >
          <article
            className="relative w-full max-w-3xl max-h-[90dvh] overflow-y-auto border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl animate-pop-in"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setActivePaper(null)}
              className="sticky top-4 float-right mr-4 z-10 w-10 h-10 bg-black/75 hover:bg-black text-white flex items-center justify-center"
              aria-label="Close modal"
            >
              <X size={18} />
            </button>

            {activePaper.imageUrl && (
              <div className="relative h-60 sm:h-72 w-full bg-[var(--bg-surface-elevated)] border-b border-[var(--border-subtle)] -mt-10">
                <Image
                  src={activePaper.imageUrl}
                  alt={activePaper.title}
                  fill
                  className="object-contain bg-black/30 p-2"
                  sizes="(max-width: 768px) 100vw, 800px"
                />
              </div>
            )}

            <div className="p-6 sm:p-10 space-y-6 clear-both">
              <div className="flex flex-wrap items-center gap-2.5 font-mono text-[10px] uppercase tracking-widest">
                <span className={`px-2.5 py-1 border font-bold ${getStatusClass(activePaper.status)}`}>
                  {activePaper.status}
                </span>
                {activePaper.venue && (
                  <span className="text-[var(--text-secondary)]">{activePaper.venue}</span>
                )}
                {activePaper.year && (
                  <span className="text-[var(--text-muted)]">({activePaper.year})</span>
                )}
              </div>

              <h2 className="font-display text-2xl sm:text-4xl font-bold text-[var(--text-primary)] leading-tight">
                {activePaper.title}
              </h2>

              {activePaper.authors && (
                <p className="font-mono text-xs text-[var(--text-muted)]">
                  Authors: {activePaper.authors}
                </p>
              )}

              {activePaper.doi && (
                <p className="font-mono text-xs text-[var(--accent-primary)]">
                  DOI: {activePaper.doi}
                </p>
              )}

              <div className="border-t border-[var(--border-subtle)] pt-5 space-y-2">
                <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--text-muted)]">
                  Abstract
                </p>
                <RichContent html={activePaper.abstract} className="text-sm sm:text-base" />
              </div>

              <div className="p-4 border border-[var(--border-subtle)] bg-[var(--bg-canvas)] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] uppercase tracking-widest text-[var(--text-muted)]">
                    BibTeX Citation
                  </span>
                  <button
                    type="button"
                    onClick={() => copyCitation(activePaper)}
                    className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-[var(--accent-primary)]"
                  >
                    {copiedId === activePaper.id ? <Check size={12} /> : <Copy size={12} />}
                    {copiedId === activePaper.id ? "Copied" : "Copy"}
                  </button>
                </div>
                <pre className="text-[11px] font-mono text-[var(--text-secondary)] overflow-x-auto whitespace-pre-wrap leading-relaxed">
                  {buildBibTeX(activePaper)}
                </pre>
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                {activePaper.paperUrl && (
                  <a
                    href={activePaper.paperUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-accent inline-flex items-center gap-2 px-5 py-2.5 font-mono text-xs font-bold uppercase tracking-wider"
                  >
                    <FileText size={14} /> Open Paper <ArrowUpRight size={14} />
                  </a>
                )}
                {activePaper.codeUrl && (
                  <a
                    href={activePaper.codeUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-2.5 border border-[var(--border-strong)] font-mono text-xs uppercase tracking-wider text-[var(--text-primary)]"
                  >
                    <Code2 size={14} /> Source Code / Dataset
                  </a>
                )}
              </div>
            </div>
          </article>
        </div>
      )}
    </div>
  );
};

export default ResearchPage;
