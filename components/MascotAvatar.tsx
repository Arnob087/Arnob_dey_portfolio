"use client";

import React from "react";

export type MascotMood =
  | "hero"
  | "projects"
  | "blogs"
  | "skills"
  | "about"
  | "education"
  | "research"
  | "experience"
  | "contact";

interface MascotAvatarProps {
  mood: MascotMood;
  hovered?: boolean;
  height?: number;
  variant?: "full" | "portrait";
}

function getPoseSrc(mood: MascotMood, hovered: boolean): string {
  if (mood === "projects" || mood === "blogs") return "/mascot/coding.png";
  if (mood === "education") return "/mascot/education.png";
  if (mood === "research") return "/mascot/research.png";
  if (mood === "contact") return "/mascot/contact.png";
  if (hovered || mood === "about" || mood === "skills" || mood === "experience") {
    return "/mascot/waving.png";
  }
  return "/mascot/hero.png";
}

/**
 * Studio-grade transparent 2D cartoon illustrations matched directly to Arnob Dey's
 * real photo (khaki blazer, light blue shirt, navy tie, mustache/goatee, wristwatch).
 * Zero background circle or card — floats cleanly over dark & light themes.
 */
const MascotAvatar: React.FC<MascotAvatarProps> = ({
  mood,
  hovered = false,
  height = 172,
  variant = "full",
}) => {
  const src = getPoseSrc(mood, hovered);
  const isCoding = mood === "projects" || mood === "blogs";
  const isContact = mood === "contact";

  if (variant === "portrait") {
    return (
      <div
        style={{ width: height, height }}
        className="relative overflow-hidden rounded-full shrink-0"
        aria-hidden="true"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt="Arnob cartoon avatar"
          className="w-full h-full object-cover object-[50%_18%] scale-125 select-none pointer-events-none"
        />
      </div>
    );
  }

  return (
    <div
      className="relative flex items-end justify-center select-none pointer-events-none mascot-breathe h-[112px] w-[112px] sm:h-[144px] sm:w-[144px] lg:h-[172px] lg:w-[172px]"
      aria-hidden="true"
    >
      {/* Subtle floating scenario micro-accents synced with active color palette */}
      {isCoding && (
        <span className="absolute top-2 left-1 sm:top-3 sm:left-2 font-mono text-[10px] sm:text-[11px] font-bold text-[var(--accent-primary)] animate-pulse z-10 drop-shadow">
          &lt;/&gt;
        </span>
      )}
      {isContact && (
        <svg
          className="absolute top-3 right-2 sm:top-6 sm:right-5 w-5 h-5 sm:w-7 sm:h-7 text-[var(--accent-primary)] mascot-phone-wave z-10"
          viewBox="0 0 28 28"
          fill="none"
          aria-hidden="true"
        >
          <path d="M8 6C12 10 12 18 8 22" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M15 3C21 9 21 19 15 25" stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
        </svg>
      )}

      {/* Real transparent illustrated PNG character */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        key={src}
        src={src}
        alt="Arnob cartoon character"
        className="max-h-full w-auto object-contain object-bottom drop-shadow-[0_12px_22px_rgba(0,0,0,0.42)] animate-pop-in"
        draggable={false}
      />
    </div>
  );
};

export default MascotAvatar;
