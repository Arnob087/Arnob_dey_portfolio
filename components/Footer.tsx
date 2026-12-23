"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Github, Linkedin, Instagram, Facebook, ArrowUpRight, ArrowUp, Mail, MapPin } from "lucide-react";
import { Socials } from "@/types";
import { usePortfolioUI } from "./ThemeProvider";

interface FooterProps {
  name: string;
  email?: string;
  location?: string;
  footerBio?: string;
  socials?: Socials;
}

const Footer: React.FC<FooterProps> = ({ name, email, location, footerBio, socials }) => {
  const footerRef = useRef<HTMLElement>(null);
  const [revealedCount, setRevealedCount] = useState(0);
  const { focusContact } = usePortfolioUI();

  const displayName = (name || "PORTFOLIO").toUpperCase();
  const letters = displayName.split("");

  // Pure scroll-driven letter-by-letter reveal:
  // scroll forward -> letters appear rapidly one-by-one;
  // stop scrolling -> stops immediately; scroll up -> hides in reverse.
  useEffect(() => {
    let raf = 0;

    const update = () => {
      const el = footerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight;
      // Progress starts when footer enters the bottom of viewport and finishes fast
      const travel = Math.min(rect.height * 0.92, vh * 0.65);
      const raw = (vh - rect.top) / Math.max(travel, 120);
      const clamped = Math.min(1, Math.max(0, raw));
      setRevealedCount(Math.round(clamped * letters.length));
    };

    const onScroll = () => {
      window.cancelAnimationFrame(raf);
      raf = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [letters.length]);

  const socialLinks = [
    { key: "github", url: socials?.github, Icon: Github, label: "GitHub" },
    { key: "linkedin", url: socials?.linkedin, Icon: Linkedin, label: "LinkedIn" },
    { key: "instagram", url: socials?.instagram, Icon: Instagram, label: "Instagram" },
    { key: "facebook", url: socials?.facebook, Icon: Facebook, label: "Facebook" },
  ].filter((s) => s.url);

  return (
    <footer
      ref={footerRef}
      className="relative mt-16 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden"
    >
      {/* Top Structured Content */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-8 pt-14 pb-10">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-[var(--border-subtle)]">
          {/* Brand Column */}
          <div className="md:col-span-5 space-y-4">
            <div className="flex items-center gap-2.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[var(--accent-primary)]" />
              <span className="font-display font-bold text-2xl text-[var(--text-primary)]">
                {name}
              </span>
            </div>
            <p className="text-sm text-[var(--text-muted)] max-w-sm leading-relaxed">
              {footerBio ||
                "Designing and engineering thoughtful, high-performance digital products with modern web technologies."}
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-1 text-xs font-mono text-[var(--text-muted)]">
              {location && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin size={13} className="text-[var(--accent-primary)]" /> {location}
                </span>
              )}
              {email && (
                <a
                  href={`mailto:${email}`}
                  className="inline-flex items-center gap-1.5 hover:text-[var(--accent-primary)] transition-colors"
                >
                  <Mail size={13} /> {email}
                </a>
              )}
            </div>
          </div>

          {/* Navigation Column */}
          <div className="md:col-span-3 space-y-3">
            <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--text-muted)]">
              Sections
            </p>
            <div className="grid grid-cols-2 gap-y-2.5 gap-x-4 text-sm text-[var(--text-secondary)]">
              <Link href="/#projects-showcase" className="hover:text-[var(--accent-primary)] transition-colors">Projects</Link>
              <Link href="/#education" className="hover:text-[var(--accent-primary)] transition-colors">Education</Link>
              <Link href="/#research" className="hover:text-[var(--accent-primary)] transition-colors">Research</Link>
              <Link href="/#blogs" className="hover:text-[var(--accent-primary)] transition-colors">Blogs</Link>
              <Link href="/#skills" className="hover:text-[var(--accent-primary)] transition-colors">Tech Stack</Link>
              <Link href="/#experience" className="hover:text-[var(--accent-primary)] transition-colors">Experience</Link>
              <Link href="/#about" className="hover:text-[var(--accent-primary)] transition-colors">About</Link>
              <button
                type="button"
                onClick={() => focusContact()}
                className="text-left hover:text-[var(--accent-primary)] transition-colors"
              >
                Contact
              </button>
            </div>
          </div>

          {/* Dedicated Pages Column */}
          <div className="md:col-span-2 space-y-3">
            <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--text-muted)]">
              Pages
            </p>
            <div className="flex flex-col gap-2.5 text-sm text-[var(--text-secondary)]">
              <Link href="/projects" className="inline-flex items-center gap-1 hover:text-[var(--accent-primary)] transition-colors">
                All Projects <ArrowUpRight size={13} />
              </Link>
              <Link href="/research" className="inline-flex items-center gap-1 hover:text-[var(--accent-primary)] transition-colors">
                Research Page <ArrowUpRight size={13} />
              </Link>
              <Link href="/blogs" className="inline-flex items-center gap-1 hover:text-[var(--accent-primary)] transition-colors">
                Blog Reader <ArrowUpRight size={13} />
              </Link>
            </div>
          </div>

          {/* Socials + Back to Top */}
          <div className="md:col-span-2 flex flex-col justify-between gap-6 md:items-end">
            <div className="space-y-3 md:text-right">
              <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[var(--text-muted)]">
                Connect
              </p>
              <div className="flex flex-wrap md:justify-end gap-2">
                {socialLinks.map(({ key, url, Icon, label }) => (
                  <a
                    key={key}
                    href={url}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={label}
                    className="w-9 h-9 border border-[var(--border-subtle)] hover:border-[var(--accent-primary)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--accent-primary)] transition-colors"
                  >
                    <Icon size={15} />
                  </a>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              className="inline-flex items-center gap-2 px-4 py-2 border border-[var(--border-strong)] hover:border-[var(--accent-primary)] font-mono text-[11px] uppercase tracking-wider text-[var(--text-primary)] hover:text-[var(--accent-primary)] transition-colors w-fit"
            >
              Top <ArrowUp size={13} />
            </button>
          </div>
        </div>

        {/* Scroll-Driven Giant Background Name Reveal */}
        <div
          aria-hidden="true"
          className="py-10 sm:py-14 md:py-16 flex items-center justify-center select-none overflow-hidden"
        >
          <p className="font-display font-bold tracking-[-0.04em] leading-[0.88] text-[clamp(2rem,11vw,12.5rem)] whitespace-nowrap text-center max-w-full">
            {letters.map((char, idx) => {
              const shown = idx < revealedCount;
              return (
                <span
                  key={`${char}-${idx}`}
                  className="inline-block transition-[opacity,transform,color] duration-200 ease-out"
                  style={{
                    opacity: shown ? 1 : 0.08,
                    transform: shown ? "translateY(0)" : "translateY(22px)",
                    color: shown ? "var(--accent-primary)" : "transparent",
                    WebkitTextStroke: shown
                      ? "0px transparent"
                      : "1.5px var(--border-strong)",
                  }}
                >
                  {char === " " ? "\u00A0" : char}
                </span>
              );
            })}
          </p>
        </div>

        {/* Bottom Copyright Bar */}
        <div className="pt-5 border-t border-[var(--border-subtle)] flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] font-mono text-[var(--text-muted)]">
          <span>
            &copy; {new Date().getFullYear()} {name}
            {name.toLowerCase().includes("arnob") ? " (অর্ণব দে)" : ""}. All rights reserved.
          </span>
          <span>
            Revealed {Math.min(100, Math.round((revealedCount / Math.max(letters.length, 1)) * 100))}% &bull; Press ⌘K anytime
          </span>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
