import Link from "next/link";
import { ArrowLeft, Compass } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-[72vh] flex items-center justify-center px-4 py-20">
      <div className="spotlight-card max-w-lg w-full rounded-3xl p-10 md:p-14 text-center">
        <div className="w-14 h-14 mx-auto mb-6 rounded-2xl bg-[var(--accent-primary-solid)]/15 border border-[var(--accent-primary)]/30 flex items-center justify-center text-[var(--accent-primary)]">
          <Compass size={28} />
        </div>
        <p className="font-mono text-xs uppercase tracking-[0.25em] text-[var(--accent-primary)] mb-3">
          Error 404
        </p>
        <h1 className="font-display text-5xl md:text-7xl font-bold text-gradient mb-4">
          Lost in space
        </h1>
        <p className="text-sm md:text-base text-[var(--text-muted)] mb-8 leading-relaxed">
          The page you are looking for doesn&apos;t exist or has moved to another route.
        </p>
        <Link
          href="/"
          className="inline-flex items-center gap-2 bg-[var(--accent-primary-solid)] text-white px-7 py-3.5 rounded-full font-semibold text-sm hover:opacity-90 transition-all shadow-lg shadow-indigo-500/25"
        >
          <ArrowLeft size={16} />
          Back to Home
        </Link>
      </div>
    </div>
  );
}
