"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { usePathname } from "next/navigation";
import {
  X,
  Send,
  User,
  Loader2,
  Minimize2,
} from "lucide-react";
import { apiClient } from "@/services/apiClient";
import { usePortfolioUI } from "./ThemeProvider";
import MascotAvatar, { MascotMood } from "./MascotAvatar";

interface ChatMessage {
  id: string;
  role: "user" | "bot";
  content: string;
  timestamp: Date;
}

interface ChatbotProps {
  ownerName: string;
}

const GREETING_MESSAGE = (name: string): ChatMessage => ({
  id: "greeting",
  role: "bot",
  content: `Hi there! I'm ${name}'s AI assistant. Ask me anything about their skills, projects, research, or how to get in touch!`,
  timestamp: new Date(),
});

const SUGGESTED_QUESTIONS = [
  "What skills do you have?",
  "Tell me about your projects",
  "What is your research focus?",
  "How can I contact you?",
];

const MOOD_COPY: Record<MascotMood, { badge: string; bubble: string }> = {
  hero: {
    badge: "Hi! Ask me",
    bubble: "Hey there! Need a quick tour? Click me!",
  },
  projects: {
    badge: "Shipping…",
    bubble: "Working hard on projects! Ask me about any of them.",
  },
  blogs: {
    badge: "Writing…",
    bubble: "Drafting technical blogs! Want a summary?",
  },
  skills: {
    badge: "Tech Stack",
    bubble: "Checking out the tools & stack? Ask away!",
  },
  about: {
    badge: "My Story",
    bubble: "Hi! Curious to know more about me?",
  },
  education: {
    badge: "Studying",
    bubble: "Reading up on academics! Ask about education.",
  },
  research: {
    badge: "Researching",
    bubble: "Inspecting papers & ideas! Ask about research.",
  },
  experience: {
    badge: "Career",
    bubble: "Exploring the career ledger? Let's chat!",
  },
  contact: {
    badge: "On a call",
    bubble: "Pick up the phone or send a note!",
  },
};

const SECTION_TO_MOOD: Array<{ id: string; mood: MascotMood }> = [
  { id: "projects-showcase", mood: "projects" },
  { id: "skills", mood: "skills" },
  { id: "blogs", mood: "blogs" },
  { id: "about", mood: "about" },
  { id: "education", mood: "education" },
  { id: "research", mood: "research" },
  { id: "experience", mood: "experience" },
  { id: "contact", mood: "contact" },
];

const Chatbot: React.FC<ChatbotProps> = ({ ownerName }) => {
  const pathname = usePathname();
  const { chatOpen: isOpen, setChatOpen: setIsOpen } = usePortfolioUI();
  const [messages, setMessages] = useState<ChatMessage[]>([
    GREETING_MESSAGE(ownerName),
  ]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [mood, setMood] = useState<MascotMood>("hero");
  const [hovered, setHovered] = useState(false);
  const [bubbleDismissed, setBubbleDismissed] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Detect active page / scroll section and update mascot pose automatically!
  useEffect(() => {
    if (pathname === "/projects") {
      setMood("projects");
      return;
    }
    if (pathname === "/blogs") {
      setMood("blogs");
      return;
    }
    if (pathname === "/research") {
      setMood("research");
      return;
    }
    if (pathname !== "/") {
      setMood("hero");
      return;
    }

    const detectSection = () => {
      if (window.scrollY < 260) {
        setMood("hero");
        return;
      }

      const probeY = window.innerHeight * 0.45;
      let active: MascotMood = "hero";

      for (const { id, mood: sectionMood } of SECTION_TO_MOOD) {
        const el = document.getElementById(id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= probeY && rect.bottom >= probeY * 0.35) {
          active = sectionMood;
        }
      }

      setMood(active);
    };

    detectSection();
    window.addEventListener("scroll", detectSection, { passive: true });
    window.addEventListener("resize", detectSection);
    return () => {
      window.removeEventListener("scroll", detectSection);
      window.removeEventListener("resize", detectSection);
    };
  }, [pathname]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 200);
    }
  }, [isOpen]);

  const sendMessage = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || isTyping) return;

      const userMsg: ChatMessage = {
        id: `user-${Date.now()}`,
        role: "user",
        content: trimmed,
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, userMsg]);
      setInput("");
      setIsTyping(true);

      const result = await apiClient.chat(trimmed);

      const botMsg: ChatMessage = {
        id: `bot-${Date.now()}`,
        role: "bot",
        content: result.reply,
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, botMsg]);
      setIsTyping(false);
    },
    [isTyping]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  const toggleChat = () => {
    setIsOpen((prev) => !prev);
    setBubbleDismissed(true);
  };

  const moodInfo = MOOD_COPY[mood];

  return (
    <>
      {/* Chat Window */}
      {isOpen && (
        <div className="fixed bottom-20 sm:bottom-24 inset-x-3 sm:inset-x-auto sm:right-6 z-50 sm:w-[390px] h-[480px] max-h-[74dvh] border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl flex flex-col overflow-hidden animate-pop-in">
          {/* Header with Live Mascot Mini-Avatar */}
          <div className="px-4 py-3 bg-[var(--accent-primary-solid)] text-[var(--accent-ink)] flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 shrink-0 flex items-center justify-center rounded-full bg-white/15 overflow-hidden">
                <MascotAvatar mood={isTyping ? "projects" : mood} height={38} variant="portrait" />
              </div>
              <div>
                <h3 className="font-display font-bold text-sm leading-tight">
                  {ownerName.split(" ")[0]}&apos;s Buddy
                </h3>
                <p className="opacity-80 text-[10px] font-mono flex items-center gap-1.5 mt-0.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  {isTyping ? "Thinking…" : moodInfo.badge}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={toggleChat}
              className="opacity-75 hover:opacity-100 p-1.5 transition-opacity"
              aria-label="Minimize chat"
            >
              <Minimize2 size={18} />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3.5 bg-[var(--bg-canvas)]/55">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex items-end gap-2 ${
                  msg.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                {msg.role === "bot" && (
                  <div className="w-7 h-7 shrink-0 mb-0.5 flex items-center justify-center">
                    <MascotAvatar mood={mood} height={28} variant="portrait" />
                  </div>
                )}

                <div
                  className={`max-w-[82%] px-3.5 py-2.5 text-sm leading-relaxed ${
                    msg.role === "user"
                      ? "bg-[var(--accent-primary-solid)] text-[var(--accent-ink)] font-medium"
                      : "bg-[var(--bg-surface-elevated)] text-[var(--text-primary)] border border-[var(--border-subtle)]"
                  }`}
                >
                  {msg.content}
                </div>

                {msg.role === "user" && (
                  <div className="w-7 h-7 bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] flex items-center justify-center shrink-0 mb-0.5">
                    <User size={13} className="text-[var(--text-muted)]" />
                  </div>
                )}
              </div>
            ))}

            {isTyping && (
              <div className="flex items-end gap-2">
                <div className="w-7 h-7 shrink-0 flex items-center justify-center">
                  <MascotAvatar mood="projects" height={28} variant="portrait" />
                </div>
                <div className="bg-[var(--bg-surface-elevated)] px-4 py-3 border border-[var(--border-subtle)]">
                  <div className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 bg-[var(--accent-primary)] rounded-full animate-bounce [animation-delay:0ms]" />
                    <span className="w-1.5 h-1.5 bg-[var(--accent-primary)] rounded-full animate-bounce [animation-delay:150ms]" />
                    <span className="w-1.5 h-1.5 bg-[var(--accent-primary)] rounded-full animate-bounce [animation-delay:300ms]" />
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Suggested Questions */}
          {messages.length <= 1 && !isTyping && (
            <div className="px-4 py-2.5 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] shrink-0">
              <p className="text-[10px] font-mono text-[var(--text-muted)] uppercase tracking-widest mb-2">
                Quick prompts
              </p>
              <div className="flex flex-wrap gap-1.5">
                {SUGGESTED_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => sendMessage(q)}
                    className="text-[11px] bg-[var(--bg-surface-muted)] hover:border-[var(--accent-primary)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] px-2.5 py-1 transition-colors"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Input */}
          <form
            onSubmit={handleSubmit}
            className="px-3.5 py-3 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] shrink-0"
          >
            <div className="flex items-center gap-2">
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about skills, research, projects..."
                disabled={isTyping}
                className="flex-1 px-3.5 py-2.5 bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)] focus:border-[var(--accent-primary)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none disabled:opacity-50 transition-colors"
                maxLength={500}
              />
              <button
                type="submit"
                disabled={!input.trim() || isTyping}
                className="w-10 h-10 bg-[var(--accent-primary-solid)] text-[var(--accent-ink)] flex items-center justify-center hover:opacity-90 disabled:opacity-35 transition-all shrink-0"
                aria-label="Send message"
              >
                {isTyping ? <Loader2 size={17} className="animate-spin" /> : <Send size={16} />}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Living Chest-Up Seated Mascot Launcher (scales cleanly on mobile!) */}
      <div
        className="fixed bottom-0 right-1.5 sm:right-5 z-50 flex flex-col items-end pointer-events-none"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
      >
        {/* Dynamic Speech Bubble (compact on mobile, hidden on tiny screens unless hovered) */}
        {!isOpen && (hovered || !bubbleDismissed) && (
          <div className="hidden sm:block pointer-events-auto relative glass-panel px-3.5 py-2 mb-1 mr-3 shadow-xl max-w-[210px] animate-pop-in">
            <p className="text-[11px] font-medium text-[var(--text-primary)] leading-snug">
              {moodInfo.bubble}
            </p>
            {!hovered && !bubbleDismissed && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setBubbleDismissed(true);
                }}
                className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-[var(--bg-surface-elevated)] border border-[var(--border-strong)] text-[var(--text-muted)] flex items-center justify-center text-[11px] hover:text-[var(--text-primary)]"
                aria-label="Dismiss bubble"
              >
                ×
              </button>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={toggleChat}
          className="pointer-events-auto relative group flex flex-col items-center bg-transparent border-0 p-0 focus:outline-none transition-transform duration-200 hover:scale-[1.03] active:scale-95"
          aria-label={isOpen ? "Close AI assistant" : "Chat with Arnob's assistant"}
        >
          {isOpen ? (
            <div className="mb-5 mr-2 w-12 h-12 rounded-full bg-[var(--bg-surface-elevated)] border-2 border-[var(--accent-primary)] text-[var(--text-primary)] flex items-center justify-center shadow-2xl">
              <X size={20} />
            </div>
          ) : (
            <div className="relative flex flex-col items-center">
              <MascotAvatar mood={mood} hovered={hovered} height={172} variant="full" />
              <span className="absolute bottom-1 px-2.5 py-0.5 bg-[var(--accent-primary-solid)] text-[var(--accent-ink)] font-mono text-[9px] font-bold uppercase tracking-widest shadow-md">
                {hovered ? "Ask Me" : moodInfo.badge}
              </span>
            </div>
          )}
        </button>
      </div>
    </>
  );
};

export default Chatbot;
