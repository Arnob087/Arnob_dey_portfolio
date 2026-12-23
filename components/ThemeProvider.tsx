"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";

type Theme = "dark" | "light";
export type AccentTheme = "lime" | "indigo" | "cyan" | "emerald" | "coral";

interface ThemeContextValue {
  theme: Theme;
  toggleTheme: () => void;
  setTheme: (theme: Theme) => void;
  accent: AccentTheme;
  setAccent: (accent: AccentTheme) => void;
  pureWhiteBg: boolean;
  enablePureWhiteBg: () => void;
  commandOpen: boolean;
  setCommandOpen: React.Dispatch<React.SetStateAction<boolean>>;
  chatOpen: boolean;
  setChatOpen: React.Dispatch<React.SetStateAction<boolean>>;
  openChat: () => void;
  focusContact: (presetTopic?: string) => void;
  contactTopic: string;
}

const VALID_ACCENTS: AccentTheme[] = ["lime", "indigo", "cyan", "emerald", "coral"];

const ThemeContext = createContext<ThemeContextValue | null>(null);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setThemeState] = useState<Theme>("light");
  const [accent, setAccentState] = useState<AccentTheme>("cyan");
  const [pureWhiteBg, setPureWhiteBg] = useState(true);
  const [commandOpen, setCommandOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [contactTopic, setContactTopic] = useState("Freelance Project");

  useEffect(() => {
    try {
      const savedTheme = window.localStorage.getItem("portfolio-theme-v2") as Theme | null;
      const initialTheme: Theme =
        savedTheme === "light" || savedTheme === "dark" ? savedTheme : "light";
      setThemeState(initialTheme);
      document.documentElement.setAttribute("data-theme", initialTheme);

      const savedAccent = window.localStorage.getItem("portfolio-accent-v2") as AccentTheme | null;
      const initialAccent: AccentTheme =
        savedAccent && VALID_ACCENTS.includes(savedAccent) ? savedAccent : "cyan";
      setAccentState(initialAccent);
      document.documentElement.setAttribute("data-accent", initialAccent);

      const savedBg = window.localStorage.getItem("portfolio-bg-v2");
      const resolvedBg =
        savedBg === "tinted" || savedBg === "white"
          ? savedBg
          : initialTheme === "light"
          ? "white"
          : "tinted";
      const isPureWhite = resolvedBg === "white" && initialTheme === "light";
      setPureWhiteBg(isPureWhite);
      document.documentElement.setAttribute("data-bg", isPureWhite ? "white" : "tinted");
    } catch {
      document.documentElement.setAttribute("data-theme", "light");
      document.documentElement.setAttribute("data-accent", "cyan");
      document.documentElement.setAttribute("data-bg", "white");
    }
  }, []);

  const setTheme = useCallback((next: Theme) => {
    setThemeState(next);
    document.documentElement.setAttribute("data-theme", next);
    if (next === "dark") {
      setPureWhiteBg(false);
      document.documentElement.setAttribute("data-bg", "tinted");
    }
    try {
      window.localStorage.setItem("portfolio-theme-v2", next);
      if (next === "dark") {
        window.localStorage.setItem("portfolio-bg-v2", "tinted");
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(theme === "dark" ? "light" : "dark");
  }, [theme, setTheme]);

  const setAccent = useCallback((next: AccentTheme) => {
    setAccentState(next);
    setPureWhiteBg(false);
    document.documentElement.setAttribute("data-accent", next);
    document.documentElement.setAttribute("data-bg", "tinted");
    try {
      window.localStorage.setItem("portfolio-accent-v2", next);
      window.localStorage.setItem("portfolio-bg-v2", "tinted");
    } catch {
      // ignore storage errors
    }
  }, []);

  const enablePureWhiteBg = useCallback(() => {
    setThemeState("light");
    setPureWhiteBg(true);
    document.documentElement.setAttribute("data-theme", "light");
    document.documentElement.setAttribute("data-bg", "white");
    try {
      window.localStorage.setItem("portfolio-theme-v2", "light");
      window.localStorage.setItem("portfolio-bg-v2", "white");
    } catch {
      // ignore storage errors
    }
  }, []);

  const openChat = useCallback(() => {
    setChatOpen(true);
  }, []);

  const focusContact = useCallback((presetTopic?: string) => {
    if (presetTopic) setContactTopic(presetTopic);
    setCommandOpen(false);
    setChatOpen(false);
    const el = document.getElementById("contact");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      window.setTimeout(() => {
        const input = document.getElementById("contact-name-input") as HTMLInputElement | null;
        input?.focus({ preventScroll: true });
      }, 520);
    } else {
      window.location.href = "/#contact";
    }
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      }
      if (e.key === "Escape") {
        setCommandOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <ThemeContext.Provider
      value={{
        theme,
        toggleTheme,
        setTheme,
        accent,
        setAccent,
        pureWhiteBg,
        enablePureWhiteBg,
        commandOpen,
        setCommandOpen,
        chatOpen,
        setChatOpen,
        openChat,
        focusContact,
        contactTopic,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export function usePortfolioUI() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("usePortfolioUI must be used inside ThemeProvider");
  }
  return ctx;
}
