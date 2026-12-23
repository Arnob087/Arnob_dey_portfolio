"use client";

import React, { useEffect, useRef } from "react";
import { usePortfolioUI } from "./ThemeProvider";

const ACCENT_DARK: Record<string, string> = {
  lime: "228,255,117",
  indigo: "129,140,248",
  cyan: "34,211,238",
  emerald: "52,211,153",
  coral: "251,113,133",
};

const ACCENT_LIGHT: Record<string, string> = {
  lime: "77,107,0",
  indigo: "67,56,202",
  cyan: "14,116,144",
  emerald: "4,120,87",
  coral: "190,18,60",
};

/**
 * Interactive architectural dot-field canvas synced with theme + accent palette.
 */
const AmbientCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { theme, accent } = usePortfolioUI();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;
    const pointer = { x: -9999, y: -9999 };
    const spacing = 46;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    const onMove = (e: MouseEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
    };
    const onLeave = () => {
      pointer.x = -9999;
      pointer.y = -9999;
    };

    window.addEventListener("resize", resize);
    window.addEventListener("mousemove", onMove, { passive: true });
    document.addEventListener("mouseleave", onLeave);

    const accentRgb =
      theme === "dark"
        ? ACCENT_DARK[accent] || ACCENT_DARK.lime
        : ACCENT_LIGHT[accent] || ACCENT_LIGHT.lime;
    const baseRgb = theme === "dark" ? "244,243,239" : "13,13,16";

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      const cols = Math.ceil(width / spacing) + 1;
      const rows = Math.ceil(height / spacing) + 1;

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const ox = c * spacing;
          const oy = r * spacing;
          const dx = ox - pointer.x;
          const dy = oy - pointer.y;
          const dist = Math.hypot(dx, dy);
          const radius = 155;

          if (dist < radius) {
            const influence = 1 - dist / radius;
            const push = influence * 13;
            const px = ox + (dx / (dist || 1)) * push;
            const py = oy + (dy / (dist || 1)) * push;
            ctx.beginPath();
            ctx.arc(px, py, 1.1 + influence * 1.6, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(${accentRgb}, ${0.18 + influence * 0.58})`;
            ctx.fill();
          } else {
            ctx.beginPath();
            ctx.arc(ox, oy, 0.9, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(${baseRgb}, ${theme === "dark" ? 0.08 : 0.09})`;
            ctx.fill();
          }
        }
      }

      raf = window.requestAnimationFrame(draw);
    };

    raf = window.requestAnimationFrame(draw);

    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseleave", onLeave);
    };
  }, [theme, accent]);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 -z-10 pointer-events-none"
      aria-hidden="true"
    />
  );
};

export default AmbientCanvas;
