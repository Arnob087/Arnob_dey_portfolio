"use client";

import React, { useEffect, useRef, useState } from "react";
import { Terminal as TerminalIcon } from "lucide-react";
import { PortfolioData } from "@/types";
import { usePortfolioUI } from "./ThemeProvider";

interface TerminalLine {
  id: number;
  type: "input" | "output" | "accent" | "error";
  text: string;
}

interface InteractiveTerminalProps {
  data: PortfolioData;
}

const InteractiveTerminal: React.FC<InteractiveTerminalProps> = ({ data }) => {
  const { toggleTheme, theme, openChat, focusContact } = usePortfolioUI();
  const handle = (data.name || "developer").toLowerCase().replace(/\s+/g, "-");

  const [lines, setLines] = useState<TerminalLine[]>([
    { id: 1, type: "accent", text: `${data.name} — interactive shell v3.0` },
    { id: 2, type: "output", text: `Type "help" for commands (skills, projects, contact...).` },
  ]);
  const [input, setInput] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const counterRef = useRef(3);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [lines]);

  const push = (entries: Array<{ type: TerminalLine["type"]; text: string }>) => {
    setLines((prev) => [
      ...prev,
      ...entries.map((entry) => ({
        id: counterRef.current++,
        ...entry,
      })),
    ]);
  };

  const runCommand = (raw: string) => {
    const cmd = raw.trim().toLowerCase();
    if (!cmd) return;

    push([{ type: "input", text: raw.trim() }]);

    switch (cmd) {
      case "help":
        push([
          { type: "accent", text: "Commands:" },
          { type: "output", text: "  whoami      → Role & intro" },
          { type: "output", text: "  skills      → Technical stack" },
          { type: "output", text: "  projects    → Shipped works" },
          { type: "output", text: "  research    → Interests & papers" },
          { type: "output", text: "  experience  → Career ledger" },
          { type: "output", text: "  contact     → Jump to contact form" },
          { type: "output", text: "  theme       → Toggle dark / light" },
          { type: "output", text: "  chat        → Open AI assistant" },
          { type: "output", text: "  resume      → Download resume PDF" },
          { type: "output", text: "  clear       → Clear output" },
        ]);
        break;
      case "whoami":
        push([
          { type: "accent", text: `${data.name} — ${data.tagline}` },
          { type: "output", text: `Location: ${data.location || "Earth"} • Mode: ${theme}` },
        ]);
        break;
      case "skills":
        push([
          { type: "accent", text: `Skills (${data.skills?.length || 0}):` },
          {
            type: "output",
            text: data.skills?.length
              ? `  ${data.skills.map((s) => s.name).join(" · ")}`
              : "  None added yet.",
          },
        ]);
        break;
      case "projects":
        if (!data.projects?.length) {
          push([{ type: "output", text: "No projects listed yet." }]);
        } else {
          push([
            { type: "accent", text: `Projects (${data.projects.length}):` },
            ...data.projects.slice(0, 5).map((p, idx) => ({
              type: "output" as const,
              text: `  0${idx + 1}. ${p.title} [${p.category.toUpperCase()}]`,
            })),
          ]);
        }
        break;
      case "research": {
        const interests = data.researchInterests || [];
        const papers = data.researchPapers || [];
        if (!interests.length && !papers.length) {
          push([{ type: "output", text: "No research entries added yet." }]);
        } else {
          push([
            { type: "accent", text: `Research (${interests.length} areas, ${papers.length} works):` },
            ...interests.slice(0, 4).map((r) => ({ type: "output" as const, text: `  ◆ ${r.title}` })),
            ...papers.slice(0, 3).map((p) => ({ type: "output" as const, text: `  • ${p.title} [${p.status}]` })),
          ]);
        }
        break;
      }
      case "experience":
        if (!data.experiences?.length) {
          push([{ type: "output", text: "No experience entries yet." }]);
        } else {
          push([
            { type: "accent", text: `Experience (${data.experiences.length}):` },
            ...data.experiences.slice(0, 4).map((e) => ({
              type: "output" as const,
              text: `  • ${e.role} @ ${e.company} (${e.duration})`,
            })),
          ]);
        }
        break;
      case "contact":
        focusContact();
        push([{ type: "accent", text: "Scrolling to contact section..." }]);
        break;
      case "theme":
        toggleTheme();
        push([{ type: "accent", text: `Switched to ${theme === "dark" ? "light" : "dark"} mode.` }]);
        break;
      case "chat":
        openChat();
        push([{ type: "accent", text: "Launching AI assistant..." }]);
        break;
      case "resume":
        if (data.resumeUrl) {
          const a = document.createElement("a");
          a.href = data.resumeUrl;
          a.download = data.resumeFilename ? `${data.resumeFilename}.pdf` : "Resume.pdf";
          a.click();
          push([{ type: "accent", text: "Downloading resume PDF..." }]);
        } else {
          push([{ type: "output", text: "Resume PDF is not uploaded yet." }]);
        }
        break;
      case "clear":
        setLines([]);
        break;
      default:
        push([{ type: "error", text: `unknown command: ${cmd}. Try "help".` }]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runCommand(input);
    setInput("");
  };

  return (
    <div
      className="border border-[var(--border-subtle)] bg-[#0b0b0e] text-zinc-200 flex flex-col h-[340px]"
      onClick={() => inputRef.current?.focus()}
    >
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-white/10 font-mono text-[10px] uppercase tracking-widest text-zinc-400">
        <span className="flex items-center gap-1.5">
          <TerminalIcon size={12} className="text-[#e4ff75]" />
          guest@{handle}
        </span>
        <span className="text-emerald-400">● online</span>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-3 font-mono text-xs leading-relaxed space-y-1.5">
        {lines.map((line) => (
          <div key={line.id} className="whitespace-pre-wrap break-words">
            {line.type === "input" ? (
              <div>
                <span className="text-[#e4ff75]">$ </span>
                <span className="text-white">{line.text}</span>
              </div>
            ) : line.type === "accent" ? (
              <span className="text-[#e4ff75] font-medium">{line.text}</span>
            ) : line.type === "error" ? (
              <span className="text-rose-400">{line.text}</span>
            ) : (
              <span className="text-zinc-300">{line.text}</span>
            )}
          </div>
        ))}
        <div ref={endRef} />
      </div>

      <div className="px-4 pb-2 flex flex-wrap gap-1.5">
        {["whoami", "skills", "projects", "contact"].map((chip) => (
          <button
            key={chip}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              runCommand(chip);
            }}
            className="px-2 py-0.5 border border-white/12 hover:border-[#e4ff75]/60 text-[10px] font-mono text-zinc-400 hover:text-[#e4ff75] transition-colors"
          >
            {chip}
          </button>
        ))}
      </div>

      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 px-4 py-2.5 border-t border-white/10"
      >
        <span className="text-[#e4ff75] font-mono text-xs">$</span>
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder='type "help"…'
          className="flex-1 bg-transparent font-mono text-xs text-white placeholder:text-zinc-500 outline-none"
          aria-label="Interactive terminal input"
        />
      </form>
    </div>
  );
};

export default InteractiveTerminal;
