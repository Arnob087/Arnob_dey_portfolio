"use client";

import React, { useRef, useState } from "react";

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/+-*";

interface ScrambleTextProps {
  text: string;
  className?: string;
}

/**
 * Crisp 240ms hover letter-decode animation (cyber-editorial micro-interaction).
 */
const ScrambleText: React.FC<ScrambleTextProps> = ({ text, className = "" }) => {
  const [display, setDisplay] = useState(text);
  const rafRef = useRef<number | null>(null);

  const trigger = () => {
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    if (rafRef.current) window.cancelAnimationFrame(rafRef.current);

    let frame = 0;
    const totalFrames = Math.max(12, Math.min(22, text.length * 1.4));

    const step = () => {
      frame += 1;
      const revealCount = Math.floor((frame / totalFrames) * text.length);
      const next = text
        .split("")
        .map((ch, idx) => {
          if (ch === " " || idx < revealCount) return ch;
          return GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
        })
        .join("");

      setDisplay(next);

      if (frame < totalFrames) {
        rafRef.current = window.requestAnimationFrame(step);
      } else {
        setDisplay(text);
        rafRef.current = null;
      }
    };

    rafRef.current = window.requestAnimationFrame(step);
  };

  return (
    <span onMouseEnter={trigger} className={className}>
      {display}
    </span>
  );
};

export default ScrambleText;
