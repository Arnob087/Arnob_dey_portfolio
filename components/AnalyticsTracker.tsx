"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

const VISITOR_STORAGE_KEY = "ad_portfolio_vid";
const SESSION_STORAGE_KEY = "ad_portfolio_sid";

const SECTION_LABELS: Record<string, string> = {
  "hero-top": "Hero",
  about: "About & Bio",
  "projects-showcase": "Projects Showcase",
  skills: "Tech Stack",
  research: "Research",
  education: "Education & Honors",
  experience: "Work Experience",
  "blogs-showcase": "Blogs Showcase",
  contact: "Contact Studio",
};

function getOrCreateId(storage: Storage | null, key: string, prefix: string): string {
  try {
    const existing = storage?.getItem(key);
    if (existing) return existing;
    const fresh = `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
    storage?.setItem(key, fresh);
    return fresh;
  } catch {
    return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
  }
}

function sendTrack(payload: Record<string, unknown>, useBeacon = false) {
  const body = JSON.stringify(payload);
  try {
    if (useBeacon && typeof navigator !== "undefined" && navigator.sendBeacon) {
      const blob = new Blob([body], { type: "application/json" });
      navigator.sendBeacon("/api/analytics/track", blob);
      return;
    }
    fetch("/api/analytics/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
    }).catch(() => {
      // Never disturb visitor UX if network drops
    });
  } catch {
    // Silent fail
  }
}

export default function AnalyticsTracker() {
  const pathname = usePathname();
  const pageStartRef = useRef<number>(Date.now());
  const seenSectionsRef = useRef<Set<string>>(new Set());
  const lastPathRef = useRef<string>("");

  useEffect(() => {
    if (!pathname) return;
    // Never track private admin pages
    if (pathname.startsWith("/ad-vault-087x") || pathname.startsWith("/admin")) {
      return;
    }

    // Never track the portfolio owner's own passkey / admin devices
    try {
      if (
        window.localStorage.getItem("ad_owner_device") === "1" ||
        document.cookie.includes("ad_owner_device=1")
      ) {
        return;
      }
    } catch {
      // ignore storage errors
    }

    const visitorId = getOrCreateId(
      typeof window !== "undefined" ? window.localStorage : null,
      VISITOR_STORAGE_KEY,
      "V"
    );
    const sessionId = getOrCreateId(
      typeof window !== "undefined" ? window.sessionStorage : null,
      SESSION_STORAGE_KEY,
      "S"
    );

    const meta = () => ({
      visitorId,
      sessionId,
      path: pathname,
      screen:
        typeof window !== "undefined"
          ? `${window.innerWidth}×${window.innerHeight}`
          : "",
      timezone:
        typeof Intl !== "undefined"
          ? Intl.DateTimeFormat().resolvedOptions().timeZone || ""
          : "",
      language: typeof navigator !== "undefined" ? navigator.language || "" : "",
    });

    // Send page_view once per route change
    if (lastPathRef.current !== pathname) {
      const prevPath = lastPathRef.current;
      if (prevPath) {
        const durationSec = Math.round((Date.now() - pageStartRef.current) / 1000);
        if (durationSec >= 2) {
          sendTrack({
            ...meta(),
            path: prevPath,
            eventType: "page_leave",
            target: prevPath,
            detail: `Spent ${durationSec}s`,
            durationSec,
          });
        }
      }

      lastPathRef.current = pathname;
      pageStartRef.current = Date.now();
      seenSectionsRef.current = new Set();

      sendTrack({
        ...meta(),
        eventType: "page_view",
        target: pathname,
        detail: document.title || pathname,
        referrer: document.referrer || "",
      });
    }

    // Track page exit duration on tab hide / close
    const onVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        const durationSec = Math.round((Date.now() - pageStartRef.current) / 1000);
        if (durationSec >= 2) {
          sendTrack(
            {
              ...meta(),
              eventType: "page_leave",
              target: pathname,
              detail: `Spent ${durationSec}s`,
              durationSec,
            },
            true
          );
          pageStartRef.current = Date.now();
        }
      }
    };

    document.addEventListener("visibilitychange", onVisibilityChange);

    // Track sections viewed via IntersectionObserver
    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            const id = entry.target.id;
            if (!id || seenSectionsRef.current.has(id)) continue;
            seenSectionsRef.current.add(id);
            const label = SECTION_LABELS[id] || id;
            sendTrack({
              ...meta(),
              eventType: "section_view",
              target: label,
              detail: `Scrolled to #${id}`,
            });
          }
        },
        { threshold: 0.35 }
      );

      for (const id of Object.keys(SECTION_LABELS)) {
        const el = document.getElementById(id);
        if (el) observer.observe(el);
      }
    }

    // Delegated click tracking for links & interactive buttons
    let lastClickAt = 0;
    const onClick = (e: MouseEvent) => {
      const now = Date.now();
      if (now - lastClickAt < 350) return; // debounce rapid double-clicks

      const rawTarget = e.target as HTMLElement | null;
      const el = rawTarget?.closest("a, button") as
        | HTMLAnchorElement
        | HTMLButtonElement
        | null;
      if (!el) return;

      lastClickAt = now;
      const aria = el.getAttribute("aria-label") || "";
      const title = el.getAttribute("title") || "";
      const text = (el.textContent || "").replace(/\s+/g, " ").trim().slice(0, 72);
      const label = (text || aria || title || "").trim();
      const href = el.tagName === "A" ? (el as HTMLAnchorElement).getAttribute("href") || "" : "";

      if (!label && !href) return;

      const lowerLabel = label.toLowerCase();
      const lowerHref = href.toLowerCase();

      let eventType: string = "click";
      let detail = href ? `Link: ${href.slice(0, 140)}` : `Clicked on ${pathname}`;

      if (
        lowerLabel.includes("resume") ||
        lowerLabel.includes("cv") ||
        lowerHref.includes(".pdf") ||
        lowerHref.includes("fl_attachment")
      ) {
        eventType = "resume_download";
        detail = "Downloaded Resume PDF";
      } else if (
        lowerHref.includes("github.com") ||
        lowerHref.includes("linkedin.com") ||
        lowerHref.includes("facebook.com") ||
        lowerHref.includes("instagram.com") ||
        lowerHref.startsWith("mailto:") ||
        lowerHref.startsWith("tel:")
      ) {
        eventType = "social_click";
        detail = href.slice(0, 140);
      } else if (
        lowerLabel.includes("palette") ||
        lowerLabel.includes("dark") ||
        lowerLabel.includes("light") ||
        lowerLabel.includes("pure white")
      ) {
        eventType = "theme_change";
        detail = `Theme / Palette control`;
      } else if (
        lowerLabel.includes("read article") ||
        lowerLabel.includes("read full") ||
        pathname === "/blogs"
      ) {
        eventType = "blog_read";
        detail = `Blog interaction on ${pathname}`;
      } else if (
        lowerLabel.includes("live") ||
        lowerLabel.includes("preview") ||
        lowerLabel.includes("demo") ||
        lowerLabel.includes("inspect") ||
        pathname === "/projects"
      ) {
        eventType = "project_view";
        detail = href ? `Opened ${href.slice(0, 120)}` : `Project interaction`;
      }

      sendTrack({
        ...meta(),
        eventType,
        target: label || href.slice(0, 80),
        detail,
      });
    };

    document.addEventListener("click", onClick, { passive: true });

    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      document.removeEventListener("click", onClick);
      observer?.disconnect();
    };
  }, [pathname]);

  return null;
}
