"use client";

import React, { useEffect, useRef, useState } from "react";

const INTERACTIVE_SELECTOR =
  "a, button, [role='button'], h1, h2, h3, h4, h5, p, li, label, summary, [data-focus]";

/**
 * Keeps the normal OS mouse cursor everywhere on empty space so it is always easy to track.
 * The moment the mouse hovers any text/writing or button/link, the OS cursor vanishes into
 * a crisp glowing dot + subtle focus ring that highlights the hovered item.
 */
const CustomCursor: React.FC = () => {
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const [focusing, setFocusing] = useState(false);
  const [isButton, setIsButton] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const focusedElRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (
      typeof window === "undefined" ||
      !window.matchMedia("(pointer: fine) and (hover: hover)").matches ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    setEnabled(true);

    const target = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    const ring = { x: target.x, y: target.y };
    let raf = 0;

    const clearFocusedEl = () => {
      if (focusedElRef.current) {
        focusedElRef.current.style.filter = "";
        focusedElRef.current = null;
      }
    };

    const onMove = (e: MouseEvent) => {
      target.x = e.clientX;
      target.y = e.clientY;

      const el = e.target as HTMLElement | null;
      // Do not replace cursor inside form inputs/textareas/editors so typing caret stays natural
      if (el?.closest("input, textarea, select, .ql-editor, .admin-surface")) {
        setFocusing(false);
        setIsButton(false);
        document.body.classList.remove("cursor-focusing");
        clearFocusedEl();
        return;
      }

      const match = el?.closest(INTERACTIVE_SELECTOR) as HTMLElement | null;

      if (match) {
        const buttonLike = Boolean(match.closest("a, button, [role='button']"));
        setFocusing(true);
        setIsButton(buttonLike);
        document.body.classList.add("cursor-focusing");

        if (focusedElRef.current !== match) {
          clearFocusedEl();
          focusedElRef.current = match;
          if (!buttonLike) {
            match.style.transition = match.style.transition || "filter 0.2s ease";
            match.style.filter = "brightness(1.12)";
          }
        }
      } else {
        setFocusing(false);
        setIsButton(false);
        document.body.classList.remove("cursor-focusing");
        clearFocusedEl();
      }
    };

    const onLeave = () => {
      setFocusing(false);
      setIsButton(false);
      document.body.classList.remove("cursor-focusing");
      clearFocusedEl();
    };

    const tick = () => {
      ring.x += (target.x - ring.x) * 0.22;
      ring.y += (target.y - ring.y) * 0.22;

      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${target.x}px, ${target.y}px, 0) translate(-50%, -50%)`;
      }
      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${ring.x}px, ${ring.y}px, 0) translate(-50%, -50%)`;
      }
      raf = window.requestAnimationFrame(tick);
    };

    window.addEventListener("mousemove", onMove, { passive: true });
    document.addEventListener("mouseleave", onLeave);
    raf = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(raf);
      document.body.classList.remove("cursor-focusing");
      clearFocusedEl();
      window.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseleave", onLeave);
    };
  }, []);

  if (!enabled) return null;

  return (
    <>
      {/* Subtle focus halo around the hovered text/button */}
      <div
        ref={ringRef}
        aria-hidden="true"
        className={`fixed top-0 left-0 z-[120] pointer-events-none rounded-full transition-[width,height,opacity,background-color,border-color] duration-200 ease-out ${
          focusing ? "opacity-100" : "opacity-0"
        } ${
          isButton
            ? "w-11 h-11 border-2 border-[var(--accent-primary)] bg-[var(--accent-primary)]/15"
            : "w-9 h-9 border border-[var(--accent-primary)]/60 bg-[var(--accent-primary)]/10"
        }`}
      />

      {/* Crisp center dot that replaces the OS arrow only while hovering writings/buttons */}
      <div
        ref={dotRef}
        aria-hidden="true"
        className={`fixed top-0 left-0 z-[121] pointer-events-none rounded-full bg-[var(--accent-primary)] transition-[width,height,opacity] duration-150 ${
          focusing ? "opacity-100" : "opacity-0"
        } ${isButton ? "w-2.5 h-2.5" : "w-2 h-2"}`}
      />
    </>
  );
};

export default CustomCursor;
