"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  Calendar,
  ChevronRight,
  Search,
  X,
  ArrowDown,
} from "lucide-react";
import { Blog, PortfolioData } from "@/types";
import RichContent from "./RichContent";
import Reveal from "./Reveal";

interface BlogsPageProps {
  data: PortfolioData;
}

const BlogsPage: React.FC<BlogsPageProps> = ({ data }) => {
  const router = useRouter();
  const blogs = useMemo(() => data.blogs || [], [data.blogs]);
  const [query, setQuery] = useState("");
  const [activeBlog, setActiveBlog] = useState<Blog | null>(null);
  const [returnProgress, setReturnProgress] = useState(0);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const hasNavigatedRef = useRef(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return blogs;
    return blogs.filter(
      (b) =>
        b.title.toLowerCase().includes(q) ||
        (b.excerpt || "").toLowerCase().includes(q) ||
        (b.date || "").toLowerCase().includes(q)
    );
  }, [blogs, query]);

  // Smooth scroll-to-return bridge: scrolling deeply through the bottom sentinel
  // returns the visitor cleanly to the portfolio landing page's Blogs section.
  useEffect(() => {
    const onScroll = () => {
      const sentinel = sentinelRef.current;
      if (!sentinel || activeBlog || hasNavigatedRef.current) return;

      const doc = document.documentElement;
      const distFromBottom = doc.scrollHeight - (window.scrollY + window.innerHeight);

      if (distFromBottom < 260) {
        const pct = Math.min(100, Math.max(0, ((260 - distFromBottom) / 250) * 100));
        setReturnProgress(pct);
      } else {
        setReturnProgress(0);
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (activeBlog || hasNavigatedRef.current) return;
      const doc = document.documentElement;
      const atBottom = window.scrollY + window.innerHeight >= doc.scrollHeight - 6;
      if (atBottom && e.deltaY > 25) {
        hasNavigatedRef.current = true;
        router.push("/#blogs");
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("wheel", onWheel, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("wheel", onWheel);
    };
  }, [activeBlog, router]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveBlog(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-8 py-10 md:py-16 space-y-16">
      {/* Header */}
      <div className="space-y-6 border-b border-[var(--border-subtle)] pb-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link
            href="/#blogs"
            className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.16em] text-[var(--text-muted)] hover:text-[var(--accent-primary)] transition-colors"
          >
            <ArrowLeft size={14} /> Back to Portfolio Blogs
          </Link>
          <span className="font-mono text-xs text-[var(--text-muted)]">
            {blogs.length} {blogs.length === 1 ? "Article" : "Articles"}
          </span>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[var(--accent-primary)]">
              Journal &amp; Technical Notes
            </p>
            <h1 className="font-display text-4xl sm:text-6xl font-bold tracking-tight text-[var(--text-primary)] leading-[0.98]">
              Blogs &amp; <span className="text-[var(--accent-primary)]">Writings</span>
            </h1>
            <p className="text-sm sm:text-base text-[var(--text-secondary)]">
              Click any article below to read it right here on this page without losing your place.
            </p>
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
              placeholder="Search articles..."
              className="w-full pl-10 pr-4 py-3 bg-[var(--bg-surface)] border border-[var(--border-subtle)] focus:border-[var(--accent-primary)] text-xs font-mono text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none transition-colors"
            />
          </div>
        </div>
      </div>

      {/* Blog Index List */}
      {filtered.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {filtered.map((blog, idx) => (
            <Reveal key={blog.id} delay={idx * 45}>
              <article
                onClick={() => setActiveBlog(blog)}
                className="group border border-[var(--border-subtle)] hover:border-[var(--accent-primary)] bg-[var(--bg-surface)] transition-colors cursor-pointer h-full flex flex-col"
              >
                {blog.imageUrl ? (
                  <div className="relative h-56 w-full overflow-hidden bg-[var(--bg-surface-elevated)] border-b border-[var(--border-subtle)]">
                    <Image
                      src={blog.imageUrl}
                      alt={blog.title}
                      fill
                      sizes="(max-width: 768px) 100vw, 50vw"
                      className="object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                  </div>
                ) : (
                  <div className="h-36 w-full bg-[var(--bg-surface-elevated)] border-b border-[var(--border-subtle)] flex items-center justify-center">
                    <BookOpen size={36} className="text-[var(--text-muted)] opacity-35" />
                  </div>
                )}

                <div className="p-6 flex-1 flex flex-col gap-4">
                  <div className="flex items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar size={12} className="text-[var(--accent-primary)]" />
                      {blog.date || "Recent"}
                    </span>
                    <span>No. {String(idx + 1).padStart(2, "0")}</span>
                  </div>

                  <h2 className="font-display text-2xl font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors leading-snug">
                    {blog.title}
                  </h2>

                  <div className="text-sm text-[var(--text-muted)] line-clamp-3 flex-1">
                    <RichContent html={blog.excerpt} />
                  </div>

                  <div className="pt-4 border-t border-[var(--border-subtle)] flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider font-bold text-[var(--accent-primary)]">
                      Read Article <ChevronRight size={14} className="group-hover:translate-x-1 transition-transform" />
                    </span>
                    {blog.link && (
                      <a
                        href={blog.link}
                        target="_blank"
                        rel="noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="font-mono text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)] inline-flex items-center gap-1"
                      >
                        Source <ArrowUpRight size={12} />
                      </a>
                    )}
                  </div>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      ) : (
        <div className="border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-20 text-center space-y-3">
          <BookOpen size={40} className="mx-auto text-[var(--text-muted)] opacity-40" />
          <p className="text-sm text-[var(--text-secondary)]">
            {blogs.length === 0
              ? "No blog posts published yet — check back soon."
              : "No articles match your search."}
          </p>
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="font-mono text-xs text-[var(--accent-primary)] underline"
            >
              Clear search
            </button>
          )}
        </div>
      )}

      {/* Scroll-Back Bridge to Portfolio Blogs Section */}
      <div
        ref={sentinelRef}
        className="border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 sm:p-10 text-center space-y-5"
      >
        <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[var(--accent-primary)]">
          End of Blog Archive
        </p>
        <h3 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
          Scroll down again to jump back to Portfolio → Blogs
        </h3>
        <div className="max-w-sm mx-auto h-1 bg-[var(--bg-surface-elevated)] overflow-hidden">
          <div
            className="h-full bg-[var(--accent-primary)] transition-[width] duration-150"
            style={{ width: `${returnProgress}%` }}
          />
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => router.push("/#blogs")}
            className="btn-accent inline-flex items-center gap-2 px-6 py-3 font-mono text-xs font-bold uppercase tracking-[0.14em]"
          >
            <ArrowDown size={14} /> Return to Portfolio Blogs
          </button>
          <Link
            href="/projects"
            className="inline-flex items-center gap-2 px-6 py-3 border border-[var(--border-strong)] font-mono text-xs uppercase tracking-[0.14em] text-[var(--text-primary)] hover:border-[var(--accent-primary)] transition-colors"
          >
            View All Projects <ArrowUpRight size={14} />
          </Link>
        </div>
      </div>

      {/* Inline Blog Reader Modal (read directly on /blogs!) */}
      {activeBlog && (
        <div
          className="fixed inset-0 z-[95] flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-sm"
          onClick={() => setActiveBlog(null)}
          role="dialog"
          aria-modal="true"
        >
          <article
            className="relative w-full max-w-3xl max-h-[90dvh] overflow-y-auto border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl animate-pop-in"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setActiveBlog(null)}
              className="sticky top-4 float-right mr-4 z-10 w-10 h-10 bg-black/75 hover:bg-black text-white flex items-center justify-center"
              aria-label="Close reader"
            >
              <X size={18} />
            </button>

            {activeBlog.imageUrl && (
              <div className="relative h-60 sm:h-80 w-full bg-[var(--bg-surface-elevated)] border-b border-[var(--border-subtle)] -mt-10">
                <Image
                  src={activeBlog.imageUrl}
                  alt={activeBlog.title}
                  fill
                  className="object-cover"
                  sizes="(max-width: 768px) 100vw, 800px"
                />
              </div>
            )}

            <div className="p-6 sm:p-10 space-y-6 clear-both">
              <div className="flex flex-wrap items-center gap-3 font-mono text-xs uppercase tracking-wider text-[var(--text-muted)]">
                <span className="inline-flex items-center gap-1.5 text-[var(--accent-primary)]">
                  <Calendar size={13} /> {activeBlog.date}
                </span>
                <span>&bull;</span>
                <span>By {data.name}</span>
              </div>

              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[var(--text-primary)] leading-tight">
                {activeBlog.title}
              </h2>

              <div className="border-t border-[var(--border-subtle)] pt-6 text-base leading-relaxed">
                <RichContent html={activeBlog.excerpt} />
              </div>

              <div className="pt-6 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={() => setActiveBlog(null)}
                  className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  <ArrowLeft size={14} /> Back to All Blogs
                </button>

                {activeBlog.link && (
                  <a
                    href={activeBlog.link}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-accent inline-flex items-center gap-2 px-5 py-2.5 font-mono text-xs font-bold uppercase tracking-wider"
                  >
                    Read Full Post Externally <ArrowUpRight size={14} />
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

export default BlogsPage;
