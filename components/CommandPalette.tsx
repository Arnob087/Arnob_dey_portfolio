"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  Home,
  FolderGit2,
  Briefcase,
  User,
  Code2,
  GraduationCap,
  Mail,
  Moon,
  Sun,
  Download,
  Copy,
  Check,
  Sparkles,
  ExternalLink,
  ArrowRight,
  Github,
  Linkedin,
  BookOpen,
  Palette,
  FlaskConical,
} from "lucide-react";
import { PortfolioData } from "@/types";
import { usePortfolioUI, AccentTheme } from "./ThemeProvider";

interface CommandItem {
  id: string;
  group: string;
  label: string;
  hint?: string;
  icon: React.ReactNode;
  action: () => void;
}

interface CommandPaletteProps {
  data: PortfolioData;
}

const CommandPalette: React.FC<CommandPaletteProps> = ({ data }) => {
  const router = useRouter();
  const { commandOpen, setCommandOpen, theme, toggleTheme, setAccent, openChat, focusContact } =
    usePortfolioUI();
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (commandOpen) {
      setQuery("");
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [commandOpen]);

  const navigate = useCallback(
    (href: string) => {
      setCommandOpen(false);
      router.push(href);
    },
    [router, setCommandOpen]
  );

  const items = useMemo<CommandItem[]>(() => {
    const list: CommandItem[] = [
      {
        id: "nav-home",
        group: "Navigation",
        label: "Go to Home",
        hint: "/",
        icon: <Home size={16} />,
        action: () => navigate("/"),
      },
      {
        id: "nav-projects",
        group: "Navigation",
        label: "All Projects & Certs",
        hint: "/projects",
        icon: <FolderGit2 size={16} />,
        action: () => navigate("/projects"),
      },
      {
        id: "nav-blogs",
        group: "Navigation",
        label: "All Blogs & Reader",
        hint: "/blogs",
        icon: <BookOpen size={16} />,
        action: () => navigate("/blogs"),
      },
      {
        id: "nav-research",
        group: "Navigation",
        label: "Research & Publications",
        hint: "/research",
        icon: <FlaskConical size={16} />,
        action: () => navigate("/research"),
      },
      {
        id: "nav-about",
        group: "Navigation",
        label: "About Me",
        hint: "#about",
        icon: <User size={16} />,
        action: () => navigate("/#about"),
      },
      {
        id: "nav-exp",
        group: "Navigation",
        label: "Experience Timeline",
        hint: "#experience",
        icon: <Briefcase size={16} />,
        action: () => navigate("/#experience"),
      },
      {
        id: "nav-skills",
        group: "Navigation",
        label: "Technical Stack",
        hint: "#skills",
        icon: <Code2 size={16} />,
        action: () => navigate("/#skills"),
      },
      {
        id: "nav-edu",
        group: "Navigation",
        label: "Education",
        hint: "#education",
        icon: <GraduationCap size={16} />,
        action: () => navigate("/#education"),
      },
      {
        id: "nav-contact",
        group: "Quick Actions",
        label: "Jump to Contact Form",
        hint: "#contact",
        icon: <Mail size={16} />,
        action: () => focusContact(),
      },
      {
        id: "act-theme",
        group: "Quick Actions",
        label: theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode",
        hint: "Theme",
        icon: theme === "dark" ? <Sun size={16} /> : <Moon size={16} />,
        action: () => {
          toggleTheme();
          setCommandOpen(false);
        },
      },
      ...(["lime", "indigo", "cyan", "emerald", "coral"] as AccentTheme[]).map((color) => ({
        id: `accent-${color}`,
        group: "Color Palette",
        label: `Palette → ${color.charAt(0).toUpperCase() + color.slice(1)}`,
        hint: "Color",
        icon: <Palette size={16} />,
        action: () => {
          setAccent(color);
          setCommandOpen(false);
        },
      })),
      {
        id: "act-chat",
        group: "Quick Actions",
        label: "Ask AI Assistant",
        hint: "Chat",
        icon: <Sparkles size={16} />,
        action: () => {
          setCommandOpen(false);
          openChat();
        },
      },
    ];

    if (data.email) {
      list.push({
        id: "act-email",
        group: "Quick Actions",
        label: copiedEmail ? "Email Copied!" : `Copy Email (${data.email})`,
        hint: "Copy",
        icon: copiedEmail ? <Check size={16} /> : <Copy size={16} />,
        action: () => {
          navigator.clipboard?.writeText(data.email);
          setCopiedEmail(true);
          setTimeout(() => {
            setCopiedEmail(false);
            setCommandOpen(false);
          }, 700);
        },
      });
    }

    if (data.resumeUrl) {
      list.push({
        id: "act-resume",
        group: "Quick Actions",
        label: "Download Resume (PDF)",
        hint: "PDF",
        icon: <Download size={16} />,
        action: () => {
          const a = document.createElement("a");
          a.href = data.resumeUrl!;
          a.download = data.resumeFilename ? `${data.resumeFilename}.pdf` : "Resume.pdf";
          a.click();
          setCommandOpen(false);
        },
      });
    }

    (data.projects || []).forEach((p) => {
      list.push({
        id: `proj-${p.id}`,
        group: "Projects",
        label: p.title,
        hint: p.category.toUpperCase(),
        icon: <FolderGit2 size={16} />,
        action: () => {
          setCommandOpen(false);
          if (p.link) {
            window.open(p.link, "_blank", "noopener,noreferrer");
          } else {
            router.push("/projects");
          }
        },
      });
    });

    (data.blogs || []).forEach((b) => {
      list.push({
        id: `blog-${b.id}`,
        group: "Writings",
        label: b.title,
        hint: b.date,
        icon: <BookOpen size={16} />,
        action: () => {
          setCommandOpen(false);
          if (b.link) {
            window.open(b.link, "_blank", "noopener,noreferrer");
          } else {
            router.push("/projects#writings");
          }
        },
      });
    });

    (data.researchPapers || []).forEach((rp) => {
      list.push({
        id: `res-${rp.id}`,
        group: "Research",
        label: rp.title,
        hint: rp.status,
        icon: <FlaskConical size={16} />,
        action: () => {
          setCommandOpen(false);
          if (rp.paperUrl) {
            window.open(rp.paperUrl, "_blank", "noopener,noreferrer");
          } else {
            router.push("/research");
          }
        },
      });
    });

    if (data.socials?.github) {
      list.push({
        id: "soc-github",
        group: "Socials",
        label: "GitHub Profile",
        hint: "External",
        icon: <Github size={16} />,
        action: () => {
          window.open(data.socials.github, "_blank", "noopener,noreferrer");
          setCommandOpen(false);
        },
      });
    }

    if (data.socials?.linkedin) {
      list.push({
        id: "soc-linkedin",
        group: "Socials",
        label: "LinkedIn Profile",
        hint: "External",
        icon: <Linkedin size={16} />,
        action: () => {
          window.open(data.socials.linkedin, "_blank", "noopener,noreferrer");
          setCommandOpen(false);
        },
      });
    }

    return list;
  }, [data, theme, toggleTheme, setAccent, openChat, focusContact, copiedEmail, navigate, router, setCommandOpen]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q) ||
        (item.hint && item.hint.toLowerCase().includes(q))
    );
  }, [items, query]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) => (filtered.length ? (prev + 1) % filtered.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) =>
        filtered.length ? (prev - 1 + filtered.length) % filtered.length : 0
      );
    } else if (e.key === "Enter" && filtered[selectedIndex]) {
      e.preventDefault();
      filtered[selectedIndex].action();
    }
  };

  if (!commandOpen) return null;

  const groups = Array.from(new Set(filtered.map((i) => i.group)));

  let runningIndex = -1;

  return (
    <div
      className="fixed inset-0 z-[90] flex items-start justify-center pt-[7vh] sm:pt-[12vh] px-3 sm:px-4 bg-black/60 backdrop-blur-sm"
      onClick={() => setCommandOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
    >
      <div
        className="w-full max-w-xl rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl overflow-hidden animate-pop-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[var(--border-subtle)]">
          <Search size={18} className="text-[var(--accent-primary)] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Search projects, jump to sections, or run actions..."
            className="flex-1 bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none"
          />
          <kbd className="hidden sm:inline-flex items-center px-2 py-0.5 text-[10px] font-mono rounded border border-[var(--border-subtle)] text-[var(--text-muted)]">
            ESC
          </kbd>
        </div>

        {/* Results */}
        <div className="max-h-[58dvh] sm:max-h-[380px] overflow-y-auto py-2">
          {filtered.length === 0 ? (
            <div className="py-12 text-center text-sm text-[var(--text-muted)]">
              No matching commands or projects found.
            </div>
          ) : (
            groups.map((group) => (
              <div key={group} className="mb-2 last:mb-0">
                <p className="px-4 py-1.5 text-[10px] font-mono uppercase tracking-widest text-[var(--text-muted)]">
                  {group}
                </p>
                {filtered
                  .filter((item) => item.group === group)
                  .map((item) => {
                    runningIndex += 1;
                    const idx = runningIndex;
                    const isSelected = idx === selectedIndex;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onMouseEnter={() => setSelectedIndex(idx)}
                        onClick={item.action}
                        className={`w-full flex items-center justify-between gap-3 px-4 py-2.5 text-left text-sm transition-colors ${
                          isSelected
                            ? "bg-[var(--accent-primary-solid)]/15 text-[var(--text-primary)]"
                            : "text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)]"
                        }`}
                      >
                        <span className="flex items-center gap-3 min-w-0">
                          <span
                            className={
                              isSelected ? "text-[var(--accent-primary)]" : "text-[var(--text-muted)]"
                            }
                          >
                            {item.icon}
                          </span>
                          <span className="truncate font-medium">{item.label}</span>
                        </span>
                        <span className="flex items-center gap-2 shrink-0 text-[11px] font-mono text-[var(--text-muted)]">
                          {item.hint && <span>{item.hint}</span>}
                          {isSelected &&
                            (item.hint === "External" ? (
                              <ExternalLink size={12} />
                            ) : (
                              <ArrowRight size={12} className="text-[var(--accent-primary)]" />
                            ))}
                        </span>
                      </button>
                    );
                  })}
              </div>
            ))
          )}
        </div>

        {/* Footer hints */}
        <div className="px-4 py-2.5 border-t border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] flex items-center justify-between text-[11px] font-mono text-[var(--text-muted)]">
          <div className="flex items-center gap-3">
            <span>↑↓ navigate</span>
            <span>↵ select</span>
          </div>
          <span>Powered by {data.name.split(" ")[0]}&apos;s OS</span>
        </div>
      </div>
    </div>
  );
};

export default CommandPalette;
