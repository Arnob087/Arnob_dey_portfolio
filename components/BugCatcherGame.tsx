"use client";

import React, { useEffect, useRef, useState } from "react";
import { Bug, Play, RotateCcw, Trophy, Zap } from "lucide-react";

const GAME_DURATION = 15;

const BugCatcherGame: React.FC = () => {
  const [phase, setPhase] = useState<"idle" | "playing" | "done">("idle");
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(GAME_DURATION);
  const [pos, setPos] = useState({ x: 50, y: 50 });
  const [isGolden, setIsGolden] = useState(false);
  const [newRecord, setNewRecord] = useState(false);
  const [popKey, setPopKey] = useState(0);
  const scoreRef = useRef(0);

  useEffect(() => {
    try {
      const saved = Number(window.localStorage.getItem("portfolio-bug-highscore") || "0");
      if (!Number.isNaN(saved)) setHighScore(saved);
    } catch {
      // ignore
    }
  }, []);

  const randomizeBug = () => {
    setPos({
      x: 16 + Math.random() * 68,
      y: 22 + Math.random() * 58,
    });
    setIsGolden(Math.random() < 0.22);
  };

  const startGame = () => {
    scoreRef.current = 0;
    setScore(0);
    setTimeLeft(GAME_DURATION);
    setNewRecord(false);
    setPhase("playing");
    randomizeBug();
  };

  useEffect(() => {
    if (phase !== "playing") return;
    const timer = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          setPhase("done");
          setHighScore((hs) => {
            if (scoreRef.current > hs) {
              setNewRecord(true);
              try {
                window.localStorage.setItem(
                  "portfolio-bug-highscore",
                  String(scoreRef.current)
                );
              } catch {
                // ignore
              }
              return scoreRef.current;
            }
            return hs;
          });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [phase]);

  const catchBug = () => {
    if (phase !== "playing") return;
    const pts = isGolden ? 3 : 1;
    scoreRef.current += pts;
    setScore(scoreRef.current);
    setPopKey((k) => k + 1);
    randomizeBug();
  };

  return (
    <div className="relative rounded-2xl border border-[var(--border-subtle)] bg-[#070b14] text-white h-[340px] overflow-hidden flex flex-col select-none">
      {/* Top HUD */}
      <div className="px-4 py-2.5 flex items-center justify-between border-b border-white/[0.08] bg-white/[0.03] font-mono text-[11px] z-10">
        <span className="flex items-center gap-1.5 text-emerald-400">
          <Zap size={12} /> Score: <strong className="text-white">{score}</strong>
        </span>
        <span
          className={`px-2 py-0.5 rounded-md ${
            phase === "playing" && timeLeft <= 5
              ? "bg-rose-500/20 text-rose-300"
              : "bg-white/10 text-slate-200"
          }`}
        >
          {timeLeft}s
        </span>
        <span className="flex items-center gap-1 text-amber-300">
          <Trophy size={12} /> {highScore}
        </span>
      </div>

      {/* Play Arena */}
      <div className="relative flex-1 overflow-hidden">
        {/* subtle grid */}
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              "radial-gradient(rgba(255,255,255,0.28) 1px, transparent 1px)",
            backgroundSize: "20px 20px",
          }}
        />

        {phase === "idle" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-[var(--accent-primary-solid)]/25 border border-[var(--accent-primary)]/40 flex items-center justify-center text-[var(--accent-primary)] animate-float">
              <Bug size={28} />
            </div>
            <div>
              <h3 className="font-display text-lg font-bold">Squash the Bugs!</h3>
              <p className="text-xs text-slate-400 mt-1 max-w-[230px]">
                Catch as many bugs as you can in 15s. Golden bugs give +3 pts!
              </p>
            </div>
            <button
              type="button"
              onClick={startGame}
              className="btn-premium inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-white text-xs font-bold"
            >
              <Play size={14} fill="white" /> Start Mini-Game
            </button>
          </div>
        )}

        {phase === "playing" && (
          <button
            key={popKey}
            type="button"
            onClick={catchBug}
            style={{
              left: `${pos.x}%`,
              top: `${pos.y}%`,
              transform: "translate(-50%, -50%)",
            }}
            className={`absolute w-12 h-12 rounded-2xl flex items-center justify-center transition-transform active:scale-75 hover:scale-110 shadow-xl animate-pop-in ${
              isGolden
                ? "bg-gradient-to-br from-amber-300 to-orange-500 text-slate-950 shadow-amber-400/50"
                : "bg-[var(--accent-primary-solid)] text-[var(--accent-ink)]"
            }`}
            aria-label="Catch bug"
          >
            <Bug size={22} />
            {isGolden && (
              <span className="absolute -top-2 -right-2 px-1.5 py-0.5 rounded-full bg-white text-[9px] font-bold text-orange-600">
                +3
              </span>
            )}
          </button>
        )}

        {phase === "done" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center gap-3 animate-pop-in">
            <Trophy
              size={34}
              className={newRecord ? "text-amber-300" : "text-[var(--accent-primary)]"}
            />
            <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-emerald-400">
              {newRecord ? "New High Score!" : "Deployment Complete"}
            </p>
            <h3 className="font-display text-3xl font-bold">
              {score} <span className="text-base text-slate-400 font-normal">bugs squashed</span>
            </h3>
            <p className="text-xs text-slate-400 max-w-[230px]">
              {score >= 18
                ? "Senior Debugger energy! Seriously impressive reflexes."
                : score >= 10
                ? "Clean sweep! You kept production stable."
                : "Warm-up complete — try beating your high score!"}
            </p>
            <button
              type="button"
              onClick={startGame}
              className="mt-1 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-bold transition-colors"
            >
              <RotateCcw size={13} /> Play Again
            </button>
          </div>
        )}
      </div>

      {/* Bottom hint */}
      <div className="px-4 py-2 border-t border-white/[0.06] text-[10px] font-mono text-slate-400 text-center">
        {phase === "playing"
          ? "Click the bugs fast — golden ones are worth +3!"
          : "A quick playful break while exploring my portfolio"}
      </div>
    </div>
  );
};

export default BugCatcherGame;
