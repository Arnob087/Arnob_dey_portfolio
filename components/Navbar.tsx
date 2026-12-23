"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  Menu,
  X,
  User,
  Github,
  Linkedin,
  Facebook,
  Search,
  Moon,
  Sun,
  ArrowUpRight,
  Palette,
} from "lucide-react";
import { Socials } from "@/types";
import { usePortfolioUI, AccentTheme } from "./ThemeProvider";

interface NavbarProps {
  name: string;
  profileImageUrl?: string;
  socials?: Socials;
  availableForWork?: boolean;
  availabilityText?: string;
}

const ACCENTS: { id: AccentTheme; label: string; dot: string }[] = [
  { id: "lime", label: "Acid Lime", dot: "bg-[#d9ff4d]" },
  { id: "indigo", label: "Indigo", dot: "bg-indigo-500" },
  { id: "cyan", label: "Cyber Cyan", dot: "bg-cyan-400" },
  { id: "emerald", label: "Emerald", dot: "bg-emerald-400" },
  { id: "coral", label: "Coral", dot: "bg-rose-400" },
];

const Navbar: React.FC<NavbarProps> = ({
  name,
  profileImageUrl,
  socials,
  availableForWork = true,
  availabilityText,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();
  const {
    theme,
    toggleTheme,
    accent,
    setAccent,
    pureWhiteBg,
    enablePureWhiteBg,
    setCommandOpen,
    focusContact,
  } = usePortfolioUI();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
    setPaletteOpen(false);
  }, [pathname]);

  const navItems = [
    { href: "/projects", label: "Projects" },
    { href: "/research", label: "Research" },
    { href: "/blogs", label: "Blogs" },
    { href: "/#education", label: "Education" },
    { href: "/#skills", label: "Stack" },
    { href: "/#experience", label: "Experience" },
    { href: "/#about", label: "About" },
  ];

  return (
    <header
      className={`sticky top-0 z-50 border-b transition-colors duration-300 ${
        scrolled
          ? "bg-[var(--bg-glass)] backdrop-blur-xl border-[var(--border-subtle)]"
          : "bg-[var(--bg-canvas)]/40 backdrop-blur-sm border-transparent"
      }`}
    >
      <nav className="max-w-7xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-3">
        {/* Brand */}
        <Link href="/" className="flex items-center gap-2.5 group shrink-0 min-w-0">
          <div className="relative w-8 h-8 rounded-full overflow-hidden border border-[var(--border-strong)] shrink-0">
            {profileImageUrl ? (
              <Image
                src={profileImageUrl}
                alt={name || "Profile"}
                width={32}
                height={32}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-[var(--bg-surface-elevated)] flex items-center justify-center">
                <User size={14} className="text-[var(--text-muted)]" />
              </div>
            )}
            <span
              className={`absolute bottom-0 right-0 w-2 h-2 rounded-full border border-[var(--bg-canvas)] ${
                availableForWork ? "bg-emerald-400" : "bg-zinc-500"
              }`}
            />
          </div>
          <span
            className="font-display text-sm sm:text-[15px] font-bold tracking-tight text-[var(--text-primary)] truncate max-w-[140px]"
            title={availabilityText || ""}
          >
            {name || "Portfolio"}
          </span>
        </Link>

        {/* One-click access to EVERY section & page */}
        <div className="hidden lg:flex items-center gap-5 xl:gap-6">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`text-[11px] font-mono uppercase tracking-[0.13em] transition-colors whitespace-nowrap ${
                pathname === item.href
                  ? "text-[var(--accent-primary)] font-bold"
                  : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </div>

        {/* Right Controls: ⌘K, Color Palette Picker, Dark/Light, Contact */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setCommandOpen(true)}
            className="hidden sm:inline-flex items-center gap-1.5 h-8 px-2.5 border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-[11px] font-mono text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
            aria-label="Open command palette"
          >
            <Search size={12} />
            <span>⌘K</span>
          </button>

          {/* Restored Color Palette Switcher */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setPaletteOpen((p) => !p)}
              className="w-8 h-8 border border-[var(--border-subtle)] hover:border-[var(--accent-primary)] flex items-center justify-center text-[var(--accent-primary)] transition-colors"
              aria-label="Change color palette"
              title="Color palette"
            >
              <Palette size={14} />
            </button>
            {paletteOpen && (
              <div className="absolute right-0 mt-2 p-2.5 glass-panel shadow-2xl flex items-center gap-2 animate-pop-in z-50">
                {ACCENTS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setAccent(item.id);
                      setPaletteOpen(false);
                    }}
                    title={item.label}
                    aria-label={`Switch palette to ${item.label}`}
                    className={`w-6 h-6 rounded-full ${item.dot} transition-transform ${
                      accent === item.id && !pureWhiteBg
                        ? "scale-115 ring-2 ring-[var(--text-primary)] ring-offset-2 ring-offset-[var(--bg-surface)]"
                        : accent === item.id && pureWhiteBg
                        ? "ring-1 ring-[var(--text-primary)]/60 opacity-95 hover:scale-110"
                        : "opacity-75 hover:opacity-100 hover:scale-110"
                    }`}
                  />
                ))}
                <span className="h-5 w-px bg-[var(--border-subtle)] mx-0.5" aria-hidden="true" />
                <button
                  type="button"
                  onClick={() => {
                    enablePureWhiteBg();
                    setPaletteOpen(false);
                  }}
                  title="Pure White Background (keeps selected text color)"
                  aria-label="Switch background to pure white while keeping selected text color"
                  className={`w-6 h-6 rounded-full bg-white border border-zinc-300 shadow-inner transition-transform ${
                    pureWhiteBg
                      ? "scale-115 ring-2 ring-[var(--accent-primary)] ring-offset-2 ring-offset-[var(--bg-surface)]"
                      : "opacity-85 hover:opacity-100 hover:scale-110"
                  }`}
                />
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            className="w-8 h-8 border border-[var(--border-subtle)] hover:border-[var(--border-strong)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
            aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
          >
            {theme === "dark" ? <Sun size={14} /> : <Moon size={14} />}
          </button>

          <button
            type="button"
            onClick={() => focusContact()}
            className="hidden sm:inline-flex items-center gap-1.5 h-8 px-3.5 btn-accent text-[11px] font-mono font-bold uppercase tracking-wider"
          >
            Contact
            <ArrowUpRight size={13} />
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="lg:hidden w-8 h-8 border border-[var(--border-subtle)] flex items-center justify-center text-[var(--text-primary)]"
            aria-label="Toggle menu"
          >
            {menuOpen ? <X size={16} /> : <Menu size={16} />}
          </button>
        </div>
      </nav>

      {/* Mobile / Tablet Drawer */}
      {menuOpen && (
        <div className="lg:hidden bg-[var(--bg-canvas)] border-t border-[var(--border-subtle)] px-4 sm:px-5 py-5 space-y-4 animate-pop-in max-h-[calc(100dvh-4rem)] overflow-y-auto">
          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              setCommandOpen(true);
            }}
            className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs font-mono text-[var(--text-muted)]"
          >
            <span className="inline-flex items-center gap-2">
              <Search size={13} /> Quick search projects, blogs, research…
            </span>
            <span className="text-[10px]">⌘K</span>
          </button>

          <div className="grid grid-cols-2 gap-2">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className={`py-2.5 px-3 border font-mono text-xs uppercase tracking-wider flex items-center justify-between ${
                  pathname === item.href
                    ? "border-[var(--accent-primary)] text-[var(--accent-primary)]"
                    : "border-[var(--border-subtle)] text-[var(--text-primary)]"
                }`}
              >
                {item.label}
                <ArrowUpRight size={13} className="opacity-60" />
              </Link>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              focusContact();
            }}
            className="w-full py-3 btn-accent text-xs font-mono font-bold uppercase tracking-wider flex items-center justify-center gap-2"
          >
            Contact Me <ArrowUpRight size={14} />
          </button>

          {(socials?.github || socials?.linkedin || socials?.facebook) && (
            <div className="flex items-center justify-center gap-6 pt-1">
              {socials?.github && (
                <a href={socials.github} target="_blank" rel="noreferrer" className="text-[var(--text-muted)] hover:text-[var(--text-primary)]" aria-label="GitHub">
                  <Github size={18} />
                </a>
              )}
              {socials?.linkedin && (
                <a href={socials.linkedin} target="_blank" rel="noreferrer" className="text-[var(--text-muted)] hover:text-[var(--text-primary)]" aria-label="LinkedIn">
                  <Linkedin size={18} />
                </a>
              )}
              {socials?.facebook && (
                <a href={socials.facebook} target="_blank" rel="noreferrer" className="text-[var(--text-muted)] hover:text-[var(--text-primary)]" aria-label="Facebook">
                  <Facebook size={18} />
                </a>
              )}
            </div>
          )}
        </div>
      )}
    </header>
  );
};

export default Navbar;
