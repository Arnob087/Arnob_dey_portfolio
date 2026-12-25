"use client";

import React, { useState, useCallback, useEffect } from "react";
import Link from "next/link";
import {
  Plus,
  Trash2,
  Save,
  Lock,
  LogOut,
  CheckCircle,
  Award,
  GraduationCap,
  Image as ImageIcon,
  Globe,
  User,
  Briefcase,
  Mail,
  Upload,
  FileText,
  Github,
  Linkedin,
  Instagram,
  Facebook,
  RefreshCw,
  Type,
  ExternalLink,
  Download,
  ArrowUp,
  ArrowDown,
  Star,
  Sparkles,
  Phone,
  MapPin,
  FlaskConical,
  Activity,
  ShieldCheck,
  Fingerprint,
  ArrowLeft,
} from "lucide-react";
import {
  PortfolioData,
  Project,
  Skill,
  Education,
  Certification,
  Experience,
  Blog,
  ContactDetail,
  HighlightItem,
  ResearchInterest,
  ResearchPaper,
  ResearchStatus,
} from "@/types";
import { DEFAULT_HIGHLIGHTS } from "@/lib/constants";
import { apiClient } from "@/services/apiClient";
import RichTextEditor from "./RichTextEditor";
import ImageUploadField from "./ImageUploadField";
import AdminAnalyticsPanel from "./AdminAnalyticsPanel";
import AdminSecurityPanel from "./AdminSecurityPanel";

// ─── Helpers ──────────────────────────────────────────────

const uid = (): string =>
  `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

function updateAtIndex<T>(arr: T[], idx: number, patch: Partial<T>): T[] {
  return arr.map((item, i) => (i === idx ? { ...item, ...patch } : item));
}

function removeById<T extends { id: string }>(arr: T[], id: string): T[] {
  return arr.filter((item) => item.id !== id);
}

function moveItem<T>(arr: T[], idx: number, direction: -1 | 1): T[] {
  const target = idx + direction;
  if (target < 0 || target >= arr.length) return arr;
  const copy = [...arr];
  const temp = copy[idx];
  copy[idx] = copy[target];
  copy[target] = temp;
  return copy;
}

function sanitizeFilename(name: string): string {
  return name
    .trim()
    .replace(/\s+/g, "_")
    .replace(/[^a-zA-Z0-9_-]/g, "")
    .slice(0, 100);
}

const SKILL_COLORS = [
  { label: "Indigo", value: "bg-indigo-500" },
  { label: "Cyan", value: "bg-cyan-400" },
  { label: "Emerald", value: "bg-emerald-500" },
  { label: "Sky", value: "bg-sky-500" },
  { label: "Violet", value: "bg-violet-500" },
  { label: "Amber", value: "bg-amber-400" },
  { label: "Rose", value: "bg-rose-500" },
  { label: "Teal", value: "bg-teal-400" },
  { label: "Orange", value: "bg-orange-500" },
  { label: "Slate", value: "bg-slate-500" },
];

const SKILL_CATEGORIES = ["Frontend", "Backend", "Database", "Mobile", "AI & ML", "DevOps", "Tools"];

// ─── Reusable UI Atoms ───────────────────────────────────

const Label: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">
    {children}
  </label>
);

const Input: React.FC<React.InputHTMLAttributes<HTMLInputElement>> = (props) => (
  <input
    {...props}
    className={`w-full border border-slate-200 px-4 py-3 rounded-xl bg-white text-sm text-slate-900 outline-none focus:ring-2 ring-indigo-500/15 focus:border-indigo-400 transition-all ${props.className ?? ""}`}
  />
);

const TextArea: React.FC<React.TextareaHTMLAttributes<HTMLTextAreaElement>> = (props) => (
  <textarea
    {...props}
    className={`w-full border border-slate-200 px-4 py-3 rounded-xl bg-white text-sm text-slate-900 outline-none focus:ring-2 ring-indigo-500/15 focus:border-indigo-400 resize-none transition-all ${props.className ?? ""}`}
  />
);

const DeleteBtn: React.FC<{ onClick: () => void }> = ({ onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="text-rose-500 hover:bg-rose-50 p-2 rounded-xl transition-colors"
    aria-label="Delete"
    title="Delete item"
  >
    <Trash2 size={17} />
  </button>
);

const OrderBtns: React.FC<{
  index: number;
  length: number;
  onMove: (dir: -1 | 1) => void;
}> = ({ index, length, onMove }) => (
  <div className="flex items-center gap-1">
    <button
      type="button"
      disabled={index === 0}
      onClick={() => onMove(-1)}
      className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 disabled:opacity-30 transition-colors"
      aria-label="Move up"
      title="Move up"
    >
      <ArrowUp size={15} />
    </button>
    <button
      type="button"
      disabled={index === length - 1}
      onClick={() => onMove(1)}
      className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 disabled:opacity-30 transition-colors"
      aria-label="Move down"
      title="Move down"
    >
      <ArrowDown size={15} />
    </button>
  </div>
);

// ─── Types ────────────────────────────────────────────────

type TabKey =
  | "analytics"
  | "security"
  | "profile"
  | "projects"
  | "research"
  | "stacks"
  | "certs"
  | "blogs"
  | "exp"
  | "contact";
type SaveStatus = "idle" | "saving" | "success" | "error";

interface AdminProps {
  data: PortfolioData;
  onUpdate: (data: PortfolioData) => void;
}

// ─── Component ────────────────────────────────────────────

const AdminDashboard: React.FC<AdminProps> = ({ data, onUpdate }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [password, setPassword] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [recoveryEmail, setRecoveryEmail] = useState("");
  const [recoveryPassword, setRecoveryPassword] = useState("");
  const [recoveryCode, setRecoveryCode] = useState("");
  const [recoveryNeedsPassword, setRecoveryNeedsPassword] = useState(false);
  const [passkeyFailCount, setPasskeyFailCount] = useState(0);
  const [loginStep, setLoginStep] = useState<
    "password" | "step2" | "recover_email" | "recover_code"
  >("password");
  const [step2Methods, setStep2Methods] = useState<Array<"passkey" | "email_otp">>([]);
  const [step2Message, setStep2Message] = useState("");
  const [passkeyAvailable, setPasskeyAvailable] = useState(false);
  const [strictPasskeyLock, setStrictPasskeyLock] = useState(false);
  const [maskedEmail, setMaskedEmail] = useState("");
  const [loginError, setLoginError] = useState("");
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  useEffect(() => {
    apiClient.getAuthStatus().then((status) => {
      setPasskeyAvailable(status.passkeyAvailable);
      setStrictPasskeyLock(status.strictPasskeyLock);
      setMaskedEmail(status.maskedEmail);

      let tabUnlocked = false;
      try {
        tabUnlocked = window.sessionStorage.getItem("ad_studio_unlocked") === "1";
      } catch {
        tabUnlocked = false;
      }

      if (tabUnlocked && status.authenticated) {
        setIsAuthenticated(true);
      } else if (tabUnlocked && !status.authenticated) {
        try {
          window.sessionStorage.removeItem("ad_studio_unlocked");
        } catch {
          // ignore
        }
      }
    });
  }, []);

  const [activeTab, setActiveTab] = useState<TabKey>("profile");
  const [isDirty, setIsDirty] = useState(false);
  const [formData, setFormData] = useState<PortfolioData>({
    ...data,
    heroSubtitle: data.heroSubtitle || "",
    location: data.location || "Bangladesh",
    availableForWork:
      typeof data.availableForWork === "boolean" ? data.availableForWork : true,
    availabilityText: data.availabilityText || "Open to new opportunities",
    replyTime: data.replyTime || "Typical reply: < 24 hours",
    footerBio:
      data.footerBio ||
      "Designing and engineering thoughtful, high-performance digital products with modern web technologies.",
    highlights:
      Array.isArray(data.highlights) && data.highlights.length > 0
        ? data.highlights
        : DEFAULT_HIGHLIGHTS,
    resumeUrl: data.resumeUrl || "",
    resumeFilename: data.resumeFilename || "",
    contactDetails: data.contactDetails || [],
    projects: (data.projects || []).map((p) => ({
      ...p,
      repoUrl: p.repoUrl || "",
      techStack: Array.isArray(p.techStack) ? p.techStack : [],
    })),
    blogs: data.blogs || [],
    skills: (data.skills || []).map((s) => ({
      ...s,
      category: s.category || "",
      icon: s.icon || "bg-indigo-500",
    })),
    certifications: data.certifications || [],
    education: (data.education || []).map((e) => ({
      ...e,
      gpa: e.gpa || "",
    })),
    experiences: data.experiences || [],
    researchInterests: (data.researchInterests || []).map((r) => ({
      ...r,
      tags: Array.isArray(r.tags) ? r.tags : [],
    })),
    researchPapers: (data.researchPapers || []).map((p) => ({
      ...p,
      tags: Array.isArray(p.tags) ? p.tags : [],
      paperUrl: p.paperUrl || "",
      codeUrl: p.codeUrl || "",
      doi: p.doi || "",
      imageUrl: p.imageUrl || "",
      featured: Boolean(p.featured),
    })),
  });
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
  const [isUploadingResume, setIsUploadingResume] = useState(false);
  const [isRevalidating, setIsRevalidating] = useState(false);
  const [resumeCustomName, setResumeCustomName] = useState(
    data.resumeFilename || data.name?.replace(/\s+/g, "_") || "Resume"
  );

  // Helper that marks form dirty whenever updated
  const mutateForm = useCallback((updater: (prev: PortfolioData) => PortfolioData) => {
    setFormData(updater);
    setIsDirty(true);
  }, []);

  // ── Auth (2-Step Verification + Hardware Passkey / Fingerprint) ──────────

  const completeUnlock = useCallback(() => {
    try {
      window.sessionStorage.setItem("ad_studio_unlocked", "1");
    } catch {
      // ignore
    }
    setIsAuthenticated(true);
    setPassword("");
    setOtpCode("");
    setRecoveryEmail("");
    setRecoveryPassword("");
    setRecoveryCode("");
    setRecoveryNeedsPassword(false);
    setPasskeyFailCount(0);
    setLoginStep("password");
    setLoginError("");
  }, []);

  const handlePasskeyLogin = useCallback(async () => {
    setLoginError("");
    setIsLoggingIn(true);
    const res = await apiClient.loginWithPasskey();
    setIsLoggingIn(false);
    if (res.success) {
      completeUnlock();
    } else {
      setPasskeyFailCount((prev) => prev + 1);
      setLoginError(res.error || "Fingerprint / Passkey verification failed.");
    }
  }, [completeUnlock]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    if (!password.trim()) {
      setLoginError("Please enter your admin password.");
      return;
    }
    setIsLoggingIn(true);
    const result = await apiClient.login(password);
    setIsLoggingIn(false);
    if (result.success) {
      if (result.requiresStep2) {
        const methods = result.methods || ["email_otp"];
        setStep2Methods(methods);
        setStrictPasskeyLock(Boolean(result.strictPasskeyLock));
        if (result.maskedEmail) setMaskedEmail(result.maskedEmail);
        setStep2Message(result.message || "Complete Step 2 verification to unlock.");
        setPasskeyFailCount(0);
        setLoginStep("step2");
        setPassword("");
      } else {
        completeUnlock();
      }
    } else {
      setLoginError(result.error || "Incorrect password.");
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    const cleaned = otpCode.replace(/\s+/g, "");
    if (!/^\d{6}$/.test(cleaned)) {
      setLoginError("Enter the 6-digit verification code sent to your email.");
      return;
    }
    setIsLoggingIn(true);
    const result = await apiClient.verifyOtp(cleaned);
    setIsLoggingIn(false);
    if (result.success) {
      completeUnlock();
    } else {
      setLoginError(result.error || "Invalid or expired verification code.");
    }
  };

  const handleStartRecovery = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    if (recoveryNeedsPassword && !recoveryPassword.trim()) {
      setLoginError("Enter your Admin Password first.");
      return;
    }
    if (!recoveryEmail.trim()) {
      setLoginError("Type your full registered Gmail address to confirm your identity.");
      return;
    }
    setIsLoggingIn(true);
    const result = await apiClient.startRecovery(
      recoveryEmail.trim(),
      recoveryNeedsPassword ? recoveryPassword : undefined
    );
    setIsLoggingIn(false);
    if (result.success) {
      setStep2Message(
        result.message || "8-digit recovery code sent to your Gmail."
      );
      setRecoveryPassword("");
      setLoginStep("recover_code");
    } else {
      setLoginError(result.error || "Email confirmation failed.");
    }
  };

  const handleVerifyRecovery = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    const digits = recoveryCode.replace(/\D/g, "");
    if (!/^\d{8}$/.test(digits)) {
      setLoginError("Enter the 8-digit recovery code from your Gmail (e.g. 1234-5678).");
      return;
    }
    setIsLoggingIn(true);
    const result = await apiClient.verifyRecovery(digits);
    setIsLoggingIn(false);
    if (result.success) {
      setActiveTab("security");
      completeUnlock();
    } else {
      setLoginError(result.error || "Invalid or expired recovery code.");
    }
  };

  // ── Save + Revalidate ─────────────────────────────

  const handleSave = useCallback(async () => {
    if (!formData.name?.trim()) {
      alert("Name is required before saving.");
      return;
    }
    setSaveStatus("saving");
    const success = await apiClient.updateData(formData);
    if (success) {
      onUpdate(formData);
      setIsDirty(false);
      setSaveStatus("success");

      setIsRevalidating(true);
      await apiClient.revalidatePages();
      setIsRevalidating(false);

      setTimeout(() => setSaveStatus("idle"), 2500);
    } else {
      setSaveStatus("error");
      setTimeout(() => setSaveStatus("idle"), 3000);
    }
  }, [formData, onUpdate]);

  // ── Resume Upload ─────────────────────────────────

  const handleResumeUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowedTypes = [
      "application/pdf",
      "image/png",
      "image/jpeg",
      "image/jpg",
      "image/webp",
    ];
    if (!allowedTypes.includes(file.type)) {
      alert("Please select a PDF or image file.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      alert("File must be smaller than 10 MB.");
      return;
    }

    const customName = sanitizeFilename(resumeCustomName || formData.name || "Resume");
    if (!customName) {
      alert("Please enter a filename for the resume.");
      return;
    }

    setIsUploadingResume(true);
    const result = await apiClient.uploadAsset(file, customName);
    setIsUploadingResume(false);

    if (result.success && result.url) {
      mutateForm((prev) => ({
        ...prev,
        resumeUrl: result.url!,
        resumeFilename: customName,
      }));
    } else {
      alert(result.error || "Resume upload failed.");
    }
    e.target.value = "";
  };

  // ── Updaters ──────────────────────────────────────

  const updateField = <K extends keyof PortfolioData>(
    key: K,
    value: PortfolioData[K]
  ) => {
    mutateForm((prev) => ({ ...prev, [key]: value }));
  };

  const updateSocial = (key: string, value: string) => {
    mutateForm((prev) => ({
      ...prev,
      socials: { ...prev.socials, [key]: value },
    }));
  };

  // ═══════════════════════════════════════════════════
  // LOGIN SCREEN (2-Step Verification + Fingerprint / Passkey)
  // ═══════════════════════════════════════════════════

  if (!isAuthenticated) {
    return (
      <div className="min-h-[78vh] flex items-center justify-center px-4">
        <div className="bg-white p-7 sm:p-10 rounded-3xl shadow-xl border border-slate-200 max-w-md w-full text-center space-y-6">
          <div className="space-y-3">
            <div className="w-14 h-14 bg-indigo-50 border border-indigo-100 text-indigo-600 rounded-2xl flex items-center justify-center mx-auto">
              {loginStep === "step2" ? (
                step2Methods.includes("passkey") && strictPasskeyLock ? (
                  <Fingerprint size={28} />
                ) : (
                  <ShieldCheck size={28} />
                )
              ) : (
                <Lock size={26} />
              )}
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold text-slate-900">
                {loginStep === "step2"
                  ? "Step 2: Identity Verification"
                  : loginStep === "recover_email" || loginStep === "recover_code"
                  ? "Emergency Account Recovery"
                  : "Private Admin Vault"}
              </h1>
              <p className="text-slate-500 mt-1 text-xs leading-relaxed">
                {loginStep === "step2"
                  ? step2Message
                  : loginStep === "recover_email"
                  ? "Lost all registered devices? Confirm your exact owner Gmail address to receive an emergency recovery code."
                  : loginStep === "recover_code"
                  ? step2Message
                  : "Protected by Two-Step Verification & Hardware Passkeys"}
              </p>
            </div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-bold uppercase tracking-wider">
              <ShieldCheck size={12} />
              {strictPasskeyLock
                ? "Strict Passkey Device Lock Active"
                : passkeyAvailable
                ? "2FA + Fingerprint Ready"
                : "2-Step Email Verification Active"}
            </div>
          </div>

          {loginStep === "password" ? (
            <div className="space-y-4">
              <form onSubmit={handleLogin} className="space-y-3.5">
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-4 py-3.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 outline-none text-center text-base bg-slate-50"
                  placeholder="Step 1 · Enter Admin Password"
                  autoFocus
                  disabled={isLoggingIn}
                />
                {loginError && (
                  <p className="text-rose-600 text-xs font-semibold bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                    {loginError}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={isLoggingIn}
                  className="w-full bg-indigo-600 text-white py-3.5 rounded-xl font-bold text-sm hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-600/20 disabled:opacity-60"
                >
                  {isLoggingIn ? "Verifying Step 1…" : "Continue to Step 2 →"}
                </button>
              </form>

              {passkeyAvailable && (
                <>
                  <div className="flex items-center gap-3 text-[10px] font-mono uppercase tracking-widest text-slate-400">
                    <span className="h-px flex-1 bg-slate-200" />
                    <span>Or Trusted Device</span>
                    <span className="h-px flex-1 bg-slate-200" />
                  </div>
                  <button
                    type="button"
                    disabled={isLoggingIn}
                    onClick={handlePasskeyLogin}
                    className="w-full py-3.5 px-4 rounded-xl border-2 border-indigo-200 bg-indigo-50/70 hover:bg-indigo-100 text-indigo-700 font-bold text-sm flex items-center justify-center gap-2 transition-all disabled:opacity-60"
                  >
                    <Fingerprint size={18} />
                    Unlock with Fingerprint / Passkey
                  </button>

                  {passkeyFailCount >= 3 && (
                    <div className="pt-3 border-t border-slate-100 space-y-1.5 animate-pop-in">
                      <p className="text-[11px] text-amber-700 font-semibold">
                        No registered passkey found on this device after 3 attempts.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setLoginError("");
                          setRecoveryNeedsPassword(true);
                          setLoginStep("recover_email");
                        }}
                        className="text-xs font-bold text-indigo-600 hover:text-indigo-800 hover:underline transition-colors"
                      >
                        All devices lost? Recover account via Gmail →
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          ) : loginStep === "recover_email" ? (
            <div className="space-y-4">
              <form onSubmit={handleStartRecovery} className="space-y-3.5">
                {recoveryNeedsPassword && (
                  <div className="text-left space-y-1.5">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-slate-500 block text-center">
                      Step 1 · Admin Password
                    </label>
                    <input
                      type="password"
                      value={recoveryPassword}
                      onChange={(e) => setRecoveryPassword(e.target.value)}
                      className="w-full px-4 py-3.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 outline-none text-center text-sm bg-slate-50"
                      placeholder="Enter your Admin Password"
                      autoFocus
                      disabled={isLoggingIn}
                    />
                  </div>
                )}
                <div className="text-left space-y-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-slate-500 block text-center">
                    {recoveryNeedsPassword ? "Step 2 · " : ""}Confirm Your Full Owner Gmail Address
                  </label>
                  <input
                    type="email"
                    value={recoveryEmail}
                    onChange={(e) => setRecoveryEmail(e.target.value)}
                    className="w-full px-4 py-3.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 outline-none text-center text-sm bg-slate-50"
                    placeholder="Enter your exact Gmail address"
                    autoFocus={!recoveryNeedsPassword}
                    disabled={isLoggingIn}
                  />
                </div>
                {loginError && (
                  <p className="text-rose-600 text-xs font-semibold bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                    {loginError}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={isLoggingIn}
                  className="w-full bg-amber-600 text-white py-3.5 rounded-xl font-bold text-sm hover:bg-amber-700 transition-all shadow-lg shadow-amber-600/20 disabled:opacity-60"
                >
                  {isLoggingIn ? "Sending Recovery Alert…" : "Send 8-Digit Recovery Code to Gmail"}
                </button>
              </form>

              <button
                type="button"
                onClick={() => {
                  setLoginStep(recoveryNeedsPassword ? "password" : "step2");
                  setRecoveryPassword("");
                  setLoginError("");
                }}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-800 transition-colors"
              >
                <ArrowLeft size={13} /> Back
              </button>
            </div>
          ) : loginStep === "recover_code" ? (
            <div className="space-y-4">
              <form onSubmit={handleVerifyRecovery} className="space-y-3.5">
                <div className="text-left space-y-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-slate-500 block text-center">
                    Enter 8-Digit Recovery Code From Gmail
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={9}
                    value={recoveryCode}
                    onChange={(e) => {
                      const d = e.target.value.replace(/\D/g, "").slice(0, 8);
                      setRecoveryCode(d.length > 4 ? `${d.slice(0, 4)}-${d.slice(4)}` : d);
                    }}
                    className="w-full px-4 py-3.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 outline-none text-center font-mono text-2xl tracking-[0.25em] bg-slate-50"
                    placeholder="0000-0000"
                    autoFocus
                    disabled={isLoggingIn}
                  />
                </div>
                {loginError && (
                  <p className="text-rose-600 text-xs font-semibold bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                    {loginError}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={isLoggingIn || recoveryCode.replace(/\D/g, "").length < 8}
                  className="w-full bg-emerald-600 text-white py-3.5 rounded-xl font-bold text-sm hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-600/20 disabled:opacity-50"
                >
                  {isLoggingIn ? "Verifying Recovery…" : "Recover & Unlock Vault"}
                </button>
              </form>

              <button
                type="button"
                onClick={() => {
                  setLoginStep("password");
                  setRecoveryEmail("");
                  setRecoveryCode("");
                  setLoginError("");
                }}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-800 transition-colors"
              >
                <ArrowLeft size={13} /> Cancel Recovery
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {step2Methods.includes("passkey") && (
                <button
                  type="button"
                  disabled={isLoggingIn}
                  onClick={handlePasskeyLogin}
                  className="w-full py-3.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/20 transition-all disabled:opacity-60"
                >
                  <Fingerprint size={18} />
                  {isLoggingIn
                    ? "Waiting for Fingerprint…"
                    : "Verify with Fingerprint / Passkey"}
                </button>
              )}

              {step2Methods.includes("email_otp") && (
                <form onSubmit={handleVerifyOtp} className="space-y-3.5">
                  <div className="text-left space-y-1.5">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-slate-500 block text-center">
                      6-Digit Code Sent to {maskedEmail || "Your Email"}
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={otpCode}
                      onChange={(e) =>
                        setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                      }
                      className="w-full px-4 py-3.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 outline-none text-center font-mono text-2xl tracking-[0.4em] bg-slate-50"
                      placeholder="000000"
                      autoFocus
                      disabled={isLoggingIn}
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isLoggingIn || otpCode.length < 6}
                    className="w-full bg-emerald-600 text-white py-3.5 rounded-xl font-bold text-sm hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-600/20 disabled:opacity-50"
                  >
                    {isLoggingIn ? "Checking Code…" : "Verify Code & Unlock"}
                  </button>
                </form>
              )}

              {loginError && (
                <p className="text-rose-600 text-xs font-semibold bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                  {loginError}
                </p>
              )}

              {loginStep === "step2" &&
                step2Methods.includes("passkey") &&
                passkeyFailCount >= 3 && (
                  <div className="pt-3 border-t border-slate-100 space-y-1.5 animate-pop-in">
                    <p className="text-[11px] text-amber-700 font-semibold">
                      No registered passkey found on this device after 3 attempts.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setLoginError("");
                        setRecoveryNeedsPassword(false);
                        setLoginStep("recover_email");
                      }}
                      className="text-xs font-bold text-indigo-600 hover:text-indigo-800 hover:underline transition-colors"
                    >
                      All devices lost? Recover account via Gmail →
                    </button>
                  </div>
                )}

              <button
                type="button"
                onClick={() => {
                  setLoginStep("password");
                  setOtpCode("");
                  setRecoveryEmail("");
                  setRecoveryCode("");
                  setPasskeyFailCount(0);
                  setLoginError("");
                }}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-800 transition-colors"
              >
                <ArrowLeft size={13} /> Back to Password
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ═══════════════════════════════════════════════════
  // MAIN DASHBOARD
  // ═══════════════════════════════════════════════════

  const tabs: { id: TabKey; label: string; icon: React.ReactNode; count?: number }[] = [
    { id: "analytics", label: "Visitors & Analytics", icon: <Activity size={16} /> },
    { id: "security", label: "Security & Passkeys", icon: <ShieldCheck size={16} /> },
    { id: "profile", label: "Identity & Hero", icon: <User size={16} /> },
    {
      id: "projects",
      label: "Projects",
      icon: <ImageIcon size={16} />,
      count: formData.projects.length,
    },
    {
      id: "research",
      label: "Research",
      icon: <FlaskConical size={16} />,
      count:
        (formData.researchInterests?.length || 0) +
        (formData.researchPapers?.length || 0),
    },
    {
      id: "stacks",
      label: "Tech Stacks",
      icon: <Globe size={16} />,
      count: formData.skills.length,
    },
    {
      id: "certs",
      label: "Certificates",
      icon: <Award size={16} />,
      count: formData.certifications.length,
    },
    {
      id: "blogs",
      label: "Blogs",
      icon: <FileText size={16} />,
      count: formData.blogs.length,
    },
    {
      id: "exp",
      label: "Exp & Edu",
      icon: <GraduationCap size={16} />,
      count: formData.experiences.length + formData.education.length,
    },
    {
      id: "contact",
      label: "Contact",
      icon: <Mail size={16} />,
      count: formData.contactDetails.length,
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-2 sm:px-4 py-4 md:py-8">
      {/* ── Top Control Bar ───────────────────────── */}
      <div className="sticky top-16 z-30 bg-white/95 backdrop-blur-xl rounded-2xl border border-slate-200 shadow-sm p-3.5 sm:p-5 mb-6 sm:mb-8 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-3.5">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
              Portfolio Studio
            </h1>
            {isDirty ? (
              <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-700 text-[10px] font-bold uppercase tracking-wider">
                Unsaved changes
              </span>
            ) : (
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold uppercase tracking-wider flex items-center gap-1">
                <CheckCircle size={11} /> Synced
              </span>
            )}
          </div>
          <p className="text-slate-500 text-xs mt-1 flex items-center gap-2">
            Live MongoDB Sync &bull; Upload images directly to Cloudinary
            {isRevalidating && (
              <span className="text-indigo-600 font-semibold flex items-center gap-1">
                <RefreshCw size={12} className="animate-spin" /> Rebuilding site…
              </span>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto">
          <Link
            href="/ad-vault-087x/analytics"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 hover:bg-emerald-100 text-xs font-bold transition-colors"
          >
            <Activity size={14} /> Visitor Analytics
          </Link>

          <Link
            href="/"
            target="_blank"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-bold transition-colors"
          >
            <ExternalLink size={14} /> View Live
          </Link>

          <button
            type="button"
            onClick={handleSave}
            disabled={saveStatus === "saving"}
            className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-xs transition-all shadow-md justify-center min-w-[165px] ${
              saveStatus === "success"
                ? "bg-emerald-600 text-white"
                : saveStatus === "error"
                ? "bg-rose-600 text-white"
                : "bg-indigo-600 text-white hover:bg-indigo-700"
            }`}
          >
            {saveStatus === "saving" ? (
              <RefreshCw size={14} className="animate-spin" />
            ) : saveStatus === "success" ? (
              <>
                <CheckCircle size={15} /> Published!
              </>
            ) : saveStatus === "error" ? (
              <>Save Failed — Retry</>
            ) : (
              <>
                <Save size={15} /> Save &amp; Publish
              </>
            )}
          </button>

          <button
            type="button"
            onClick={async () => {
              try {
                window.sessionStorage.removeItem("ad_studio_unlocked");
              } catch {
                // ignore
              }
              await apiClient.logout();
              setIsAuthenticated(false);
            }}
            className="inline-flex items-center gap-1.5 bg-slate-100 text-slate-600 px-4 py-2.5 rounded-xl text-xs font-bold hover:bg-slate-200 transition-colors"
          >
            <LogOut size={14} /> Logout
          </button>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* ── Sidebar ─────────────────────────────── */}
        <div className="lg:w-60 shrink-0 flex lg:flex-col gap-1.5 overflow-x-auto pb-2 lg:pb-0">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`whitespace-nowrap shrink-0 lg:w-full text-left px-4 py-3 rounded-xl text-xs font-bold transition-all flex items-center justify-between gap-3 ${
                activeTab === tab.id
                  ? "bg-indigo-600 text-white shadow-lg shadow-indigo-600/20"
                  : "bg-white border border-slate-200/80 text-slate-600 hover:border-indigo-300 hover:text-indigo-700"
              }`}
            >
              <span className="flex items-center gap-2.5">
                {tab.icon}
                {tab.label}
              </span>
              {typeof tab.count === "number" && (
                <span
                  className={`text-[10px] font-mono px-1.5 py-0.5 rounded-md ${
                    activeTab === tab.id
                      ? "bg-white/20 text-white"
                      : "bg-slate-100 text-slate-500"
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* ── Content Area ────────────────────────── */}
        <div className="flex-1 bg-white rounded-3xl p-5 sm:p-8 shadow-sm border border-slate-200 min-w-0">
          {/* ════════ VISITORS & ANALYTICS TAB ════════ */}
          {activeTab === "analytics" && <AdminAnalyticsPanel />}

          {/* ════════ SECURITY, 2FA & PASSKEYS TAB ════════ */}
          {activeTab === "security" && <AdminSecurityPanel />}

          {/* ════════ IDENTITY & HERO TAB ════════ */}
          {activeTab === "profile" && (
            <div className="space-y-10">
              <section className="space-y-6">
                <h2 className="font-display text-2xl font-bold text-slate-900 flex items-center gap-2.5">
                  <User size={22} className="text-indigo-600" /> Identity &amp; Hero Settings
                </h2>

                <div className="grid md:grid-cols-2 gap-5">
                  <div className="space-y-1.5">
                    <Label>Full Name *</Label>
                    <Input
                      value={formData.name}
                      onChange={(e) => updateField("name", e.target.value)}
                      placeholder="Your full name"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Hero Tagline</Label>
                    <Input
                      value={formData.tagline}
                      onChange={(e) => updateField("tagline", e.target.value)}
                      placeholder="e.g. Full-Stack Developer & Designer"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Primary Email</Label>
                    <Input
                      type="email"
                      value={formData.email}
                      onChange={(e) => updateField("email", e.target.value)}
                      placeholder="your@email.com"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Location (shown in UI badges)</Label>
                    <Input
                      value={formData.location || ""}
                      onChange={(e) => updateField("location", e.target.value)}
                      placeholder="e.g. Dhaka, Bangladesh"
                    />
                  </div>
                </div>

                {/* Availability & Reply Controls */}
                <div className="p-5 rounded-2xl bg-emerald-50/60 border border-emerald-200 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold text-slate-900">Availability Status Badge</p>
                      <p className="text-xs text-slate-500">
                        Shown in the Navbar and Hero section.
                      </p>
                    </div>
                    <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={formData.availableForWork ?? true}
                        onChange={(e) => updateField("availableForWork", e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-slate-300 rounded-full peer peer-checked:bg-emerald-500 relative transition-colors after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-5" />
                      <span className="text-xs font-bold text-slate-700">
                        {formData.availableForWork ? "Available" : "Unavailable"}
                      </span>
                    </label>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label>Badge Text</Label>
                      <Input
                        value={formData.availabilityText || ""}
                        onChange={(e) => updateField("availabilityText", e.target.value)}
                        placeholder="e.g. Open to new opportunities"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Contact Reply Time</Label>
                      <Input
                        value={formData.replyTime || ""}
                        onChange={(e) => updateField("replyTime", e.target.value)}
                        placeholder="e.g. Typical reply: < 24 hours"
                      />
                    </div>
                  </div>
                </div>

                {/* Profile Picture Upload */}
                <div className="grid md:grid-cols-12 gap-6 items-start">
                  <div className="md:col-span-4">
                    <ImageUploadField
                      label="Profile Picture"
                      value={formData.profileImageUrl}
                      onChange={(url) => updateField("profileImageUrl", url)}
                      filenameHint={`${formData.name || "profile"}-avatar`}
                      aspect="square"
                      helperText="Square / portrait photo recommended"
                    />
                  </div>
                  <div className="md:col-span-8 space-y-5">
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-1.5">
                        <Type size={14} className="text-indigo-600" />
                        <Label>Hero Subtitle (Rich Text)</Label>
                      </div>
                      <RichTextEditor
                        value={formData.heroSubtitle || ""}
                        onChange={(val) => updateField("heroSubtitle", val)}
                        placeholder="Short, compelling introduction below your headline..."
                        height={120}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Footer Bio</Label>
                      <TextArea
                        rows={2}
                        value={formData.footerBio || ""}
                        onChange={(e) => updateField("footerBio", e.target.value)}
                        placeholder="Short tagline shown in the site footer..."
                      />
                    </div>
                  </div>
                </div>

                {/* Resume / CV Upload */}
                <div className="space-y-4 p-5 rounded-2xl border border-indigo-200 bg-indigo-50/40">
                  <div className="flex items-center justify-between gap-2">
                    <Label>Resume / CV (PDF)</Label>
                    {formData.resumeUrl && (
                      <span className="text-[11px] font-bold text-emerald-600 flex items-center gap-1">
                        <CheckCircle size={12} /> Uploaded
                      </span>
                    )}
                  </div>
                  <div className="grid sm:grid-cols-12 gap-3 items-end">
                    <div className="sm:col-span-7 space-y-1.5">
                      <Label>Download Filename</Label>
                      <div className="flex items-center">
                        <Input
                          value={resumeCustomName}
                          onChange={(e) => setResumeCustomName(e.target.value)}
                          placeholder="e.g. Arnob_Dey_Resume"
                          className="!rounded-r-none"
                        />
                        <span className="px-3.5 py-3 bg-slate-100 border border-l-0 border-slate-200 rounded-r-xl text-slate-500 font-mono text-xs">
                          .pdf
                        </span>
                      </div>
                    </div>
                    <div className="sm:col-span-5 flex gap-2">
                      <label className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer transition-colors">
                        <Upload size={14} />
                        {isUploadingResume ? "Uploading…" : "Upload PDF"}
                        <input
                          type="file"
                          accept=".pdf,image/*"
                          className="hidden"
                          disabled={isUploadingResume}
                          onChange={handleResumeUpload}
                        />
                      </label>
                      {formData.resumeUrl && (
                        <>
                          <a
                            href={formData.resumeUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="p-3 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                            title="Preview / Download"
                          >
                            <Download size={15} />
                          </a>
                          <button
                            type="button"
                            onClick={() => {
                              updateField("resumeUrl", "");
                              updateField("resumeFilename", "");
                            }}
                            className="p-3 rounded-xl border border-rose-200 bg-white text-rose-500 hover:bg-rose-50"
                            title="Remove resume"
                          >
                            <Trash2 size={15} />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* About Me */}
                <div className="space-y-1.5">
                  <Label>About Me — Full Biography (Rich Text)</Label>
                  <RichTextEditor
                    value={formData.about}
                    onChange={(val) => updateField("about", val)}
                    placeholder="Write your full story, mission, and background..."
                    height={180}
                  />
                </div>
              </section>

              {/* Highlights / Pillars */}
              <section className="space-y-4 pt-8 border-t border-slate-200">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h3 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                      <Sparkles size={18} className="text-indigo-600" /> About Section Highlights
                    </h3>
                    <p className="text-xs text-slate-500">
                      The 3 mini cards shown at the bottom of your About section.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updateField("highlights", [
                        ...(formData.highlights || []),
                        { id: uid(), title: "", subtitle: "" } as HighlightItem,
                      ])
                    }
                    className="text-xs font-bold text-indigo-600 bg-indigo-50 px-3.5 py-2 rounded-xl hover:bg-indigo-100"
                  >
                    + Add Highlight
                  </button>
                </div>
                <div className="grid md:grid-cols-3 gap-4">
                  {(formData.highlights || []).map((hl, idx) => (
                    <div
                      key={hl.id}
                      className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-2.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono text-slate-400">
                          CARD 0{idx + 1}
                        </span>
                        <DeleteBtn
                          onClick={() =>
                            updateField(
                              "highlights",
                              removeById(formData.highlights || [], hl.id)
                            )
                          }
                        />
                      </div>
                      <Input
                        value={hl.title}
                        placeholder="e.g. Clean Architecture"
                        onChange={(e) =>
                          updateField(
                            "highlights",
                            updateAtIndex(formData.highlights || [], idx, {
                              title: e.target.value,
                            })
                          )
                        }
                      />
                      <Input
                        value={hl.subtitle}
                        placeholder="e.g. Maintainable, typed systems"
                        onChange={(e) =>
                          updateField(
                            "highlights",
                            updateAtIndex(formData.highlights || [], idx, {
                              subtitle: e.target.value,
                            })
                          )
                        }
                      />
                    </div>
                  ))}
                </div>
              </section>

              {/* Social Links */}
              <section className="space-y-5 pt-8 border-t border-slate-200">
                <h3 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Globe size={18} className="text-indigo-600" /> Social Links
                </h3>
                <div className="grid md:grid-cols-2 gap-4">
                  {[
                    { key: "github", label: "GitHub", icon: <Github size={12} />, ph: "https://github.com/you" },
                    { key: "linkedin", label: "LinkedIn", icon: <Linkedin size={12} />, ph: "https://linkedin.com/in/you" },
                    { key: "instagram", label: "Instagram", icon: <Instagram size={12} />, ph: "https://instagram.com/you" },
                    { key: "facebook", label: "Facebook", icon: <Facebook size={12} />, ph: "https://facebook.com/you" },
                  ].map((s) => (
                    <div key={s.key} className="space-y-1.5">
                      <label className="flex items-center gap-1.5 text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                        {s.icon} {s.label}
                      </label>
                      <Input
                        value={formData.socials[s.key as keyof typeof formData.socials] || ""}
                        onChange={(e) => updateSocial(s.key, e.target.value)}
                        placeholder={s.ph}
                      />
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {/* ════════ PROJECTS TAB ════════ */}
          {activeTab === "projects" && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                  <h2 className="font-display text-2xl font-bold text-slate-900">Projects</h2>
                  <p className="text-xs text-slate-500">
                    Upload cover images, toggle Featured for the hero bento slot, and add GitHub repo + tech tags.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    updateField("projects", [
                      {
                        id: uid(),
                        title: "New Project",
                        description: "",
                        imageUrl: "",
                        link: "",
                        repoUrl: "",
                        videoUrl: "",
                        techStack: [],
                        category: "web",
                        featured: false,
                      } as Project,
                      ...formData.projects,
                    ])
                  }
                  className="inline-flex items-center gap-2 bg-indigo-600 text-white text-xs font-bold px-5 py-3 rounded-xl hover:bg-indigo-700 shadow-md"
                >
                  <Plus size={16} /> Add Project
                </button>
              </div>

              <div className="space-y-6">
                {formData.projects.map((p, idx) => (
                  <div
                    key={p.id}
                    className={`p-5 sm:p-6 border rounded-2xl space-y-5 transition-all ${
                      p.featured
                        ? "border-indigo-300 bg-indigo-50/25"
                        : "border-slate-200 bg-slate-50/40"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200/80">
                      <input
                        className="font-display font-bold text-lg sm:text-xl bg-transparent outline-none flex-1 min-w-[180px] text-slate-900 focus:text-indigo-700"
                        value={p.title}
                        placeholder="Project Title"
                        onChange={(e) =>
                          updateField(
                            "projects",
                            updateAtIndex(formData.projects, idx, { title: e.target.value })
                          )
                        }
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            updateField(
                              "projects",
                              updateAtIndex(formData.projects, idx, { featured: !p.featured })
                            )
                          }
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold transition-all ${
                            p.featured
                              ? "bg-amber-100 text-amber-700 border border-amber-200"
                              : "bg-white text-slate-500 border border-slate-200 hover:border-amber-300"
                          }`}
                        >
                          <Star size={12} className={p.featured ? "fill-amber-500 text-amber-500" : ""} />
                          {p.featured ? "Featured" : "Mark Featured"}
                        </button>
                        <OrderBtns
                          index={idx}
                          length={formData.projects.length}
                          onMove={(dir) => updateField("projects", moveItem(formData.projects, idx, dir))}
                        />
                        <DeleteBtn
                          onClick={() =>
                            updateField("projects", removeById(formData.projects, p.id))
                          }
                        />
                      </div>
                    </div>

                    <div className="grid lg:grid-cols-12 gap-6">
                      <div className="lg:col-span-5">
                        <ImageUploadField
                          label="Project Cover Image"
                          value={p.imageUrl}
                          onChange={(url) =>
                            updateField(
                              "projects",
                              updateAtIndex(formData.projects, idx, { imageUrl: url })
                            )
                          }
                          filenameHint={`project-${p.title || idx + 1}`}
                          aspect="video"
                        />
                      </div>

                      <div className="lg:col-span-7 grid sm:grid-cols-2 gap-4 content-start">
                        <div className="space-y-1.5">
                          <Label>Category</Label>
                          <select
                            className="w-full border border-slate-200 px-4 py-3 rounded-xl bg-white text-sm outline-none focus:border-indigo-400"
                            value={p.category}
                            onChange={(e) =>
                              updateField(
                                "projects",
                                updateAtIndex(formData.projects, idx, {
                                  category: e.target.value as Project["category"],
                                })
                              )
                            }
                          >
                            <option value="web">Web</option>
                            <option value="mobile">Mobile</option>
                            <option value="ai">AI</option>
                          </select>
                        </div>
                        <div className="space-y-1.5">
                          <Label>Live Demo URL</Label>
                          <Input
                            value={p.link}
                            placeholder="https://myproject.com"
                            onChange={(e) =>
                              updateField(
                                "projects",
                                updateAtIndex(formData.projects, idx, { link: e.target.value })
                              )
                            }
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label>GitHub / Source Repo URL</Label>
                          <Input
                            value={p.repoUrl || ""}
                            placeholder="https://github.com/user/repo"
                            onChange={(e) =>
                              updateField(
                                "projects",
                                updateAtIndex(formData.projects, idx, { repoUrl: e.target.value })
                              )
                            }
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label>Demo Video URL (YouTube / MP4)</Label>
                          <Input
                            value={p.videoUrl || ""}
                            placeholder="https://youtube.com/watch?v=..."
                            onChange={(e) =>
                              updateField(
                                "projects",
                                updateAtIndex(formData.projects, idx, { videoUrl: e.target.value })
                              )
                            }
                          />
                        </div>
                        <div className="sm:col-span-2 space-y-1.5">
                          <Label>Tech Stack Tags (comma-separated)</Label>
                          <Input
                            value={(p.techStack || []).join(", ")}
                            placeholder="e.g. Next.js, TypeScript, MongoDB, Tailwind"
                            onChange={(e) =>
                              updateField(
                                "projects",
                                updateAtIndex(formData.projects, idx, {
                                  techStack: e.target.value
                                    .split(",")
                                    .map((t) => t.trim())
                                    .filter(Boolean),
                                })
                              )
                            }
                          />
                          {p.techStack && p.techStack.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 pt-1">
                              {p.techStack.map((tag) => (
                                <span
                                  key={tag}
                                  className="px-2 py-0.5 rounded-md bg-indigo-50 border border-indigo-200 text-indigo-700 text-[10px] font-mono"
                                >
                                  {tag}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label>Project Description (Rich Text)</Label>
                      <RichTextEditor
                        value={p.description}
                        onChange={(val) =>
                          updateField(
                            "projects",
                            updateAtIndex(formData.projects, idx, { description: val })
                          )
                        }
                        placeholder="Highlight the problem, architecture, and impact..."
                        height={140}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ════════ RESEARCH TAB ════════ */}
          {activeTab === "research" && (
            <div className="space-y-10">
              {/* Research Interests */}
              <div className="space-y-5">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                  <div>
                    <h2 className="font-display text-2xl font-bold text-slate-900 flex items-center gap-2.5">
                      <FlaskConical size={22} className="text-indigo-600" /> Research Interests
                    </h2>
                    <p className="text-xs text-slate-500">
                      Core academic &amp; technical domains you are actively exploring.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updateField("researchInterests", [
                        {
                          id: uid(),
                          title: "",
                          description: "",
                          tags: [],
                        } as ResearchInterest,
                        ...(formData.researchInterests || []),
                      ])
                    }
                    className="inline-flex items-center gap-1.5 bg-indigo-600 text-white text-xs font-bold px-4 py-2.5 rounded-xl hover:bg-indigo-700"
                  >
                    <Plus size={15} /> Add Interest
                  </button>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  {(formData.researchInterests || []).map((ri, idx) => (
                    <div
                      key={ri.id}
                      className="p-5 border border-slate-200 rounded-2xl bg-slate-50/40 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200/80">
                        <input
                          className="font-display font-bold text-base bg-transparent outline-none flex-1 text-slate-900"
                          placeholder="e.g. Computer Vision & Medical AI"
                          value={ri.title}
                          onChange={(e) =>
                            updateField(
                              "researchInterests",
                              updateAtIndex(formData.researchInterests || [], idx, {
                                title: e.target.value,
                              })
                            )
                          }
                        />
                        <div className="flex items-center gap-1">
                          <OrderBtns
                            index={idx}
                            length={(formData.researchInterests || []).length}
                            onMove={(dir) =>
                              updateField(
                                "researchInterests",
                                moveItem(formData.researchInterests || [], idx, dir)
                              )
                            }
                          />
                          <DeleteBtn
                            onClick={() =>
                              updateField(
                                "researchInterests",
                                removeById(formData.researchInterests || [], ri.id)
                              )
                            }
                          />
                        </div>
                      </div>
                      <TextArea
                        rows={2}
                        placeholder="Short description of what you explore in this area..."
                        value={ri.description}
                        onChange={(e) =>
                          updateField(
                            "researchInterests",
                            updateAtIndex(formData.researchInterests || [], idx, {
                              description: e.target.value,
                            })
                          )
                        }
                      />
                      <div className="space-y-1">
                        <Label>Keywords (comma-separated)</Label>
                        <Input
                          placeholder="e.g. Transformers, Segmentation, XAI"
                          value={(ri.tags || []).join(", ")}
                          onChange={(e) =>
                            updateField(
                              "researchInterests",
                              updateAtIndex(formData.researchInterests || [], idx, {
                                tags: e.target.value
                                  .split(",")
                                  .map((t) => t.trim())
                                  .filter(Boolean),
                              })
                            )
                          }
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Research Papers & Ongoing Works */}
              <div className="space-y-5 pt-8 border-t border-slate-200">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                  <div>
                    <h2 className="font-display text-2xl font-bold text-slate-900">
                      Research Works &amp; Publications
                    </h2>
                    <p className="text-xs text-slate-500">
                      Add published papers, preprints, thesis, or ongoing research with figures &amp; citation details.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updateField("researchPapers", [
                        {
                          id: uid(),
                          title: "New Research Paper / Work",
                          authors: formData.name || "",
                          venue: "",
                          year: String(new Date().getFullYear()),
                          status: "Ongoing",
                          abstract: "",
                          paperUrl: "",
                          codeUrl: "",
                          doi: "",
                          imageUrl: "",
                          tags: [],
                          featured: false,
                        } as ResearchPaper,
                        ...(formData.researchPapers || []),
                      ])
                    }
                    className="inline-flex items-center gap-1.5 bg-indigo-600 text-white text-xs font-bold px-4 py-2.5 rounded-xl hover:bg-indigo-700"
                  >
                    <Plus size={15} /> Add Research Work
                  </button>
                </div>

                <div className="space-y-6">
                  {(formData.researchPapers || []).map((paper, idx) => (
                    <div
                      key={paper.id}
                      className={`p-5 sm:p-6 border rounded-2xl space-y-5 ${
                        paper.featured
                          ? "border-indigo-300 bg-indigo-50/25"
                          : "border-slate-200 bg-slate-50/40"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200/80">
                        <input
                          className="font-display font-bold text-lg bg-transparent outline-none flex-1 min-w-[200px] text-slate-900"
                          placeholder="Paper / Thesis / Research Title"
                          value={paper.title}
                          onChange={(e) =>
                            updateField(
                              "researchPapers",
                              updateAtIndex(formData.researchPapers || [], idx, {
                                title: e.target.value,
                              })
                            )
                          }
                        />
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              updateField(
                                "researchPapers",
                                updateAtIndex(formData.researchPapers || [], idx, {
                                  featured: !paper.featured,
                                })
                              )
                            }
                            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-[11px] font-bold ${
                              paper.featured
                                ? "bg-amber-100 text-amber-700 border border-amber-200"
                                : "bg-white text-slate-500 border border-slate-200"
                            }`}
                          >
                            <Star
                              size={12}
                              className={paper.featured ? "fill-amber-500 text-amber-500" : ""}
                            />
                            {paper.featured ? "Featured" : "Feature"}
                          </button>
                          <OrderBtns
                            index={idx}
                            length={(formData.researchPapers || []).length}
                            onMove={(dir) =>
                              updateField(
                                "researchPapers",
                                moveItem(formData.researchPapers || [], idx, dir)
                              )
                            }
                          />
                          <DeleteBtn
                            onClick={() =>
                              updateField(
                                "researchPapers",
                                removeById(formData.researchPapers || [], paper.id)
                              )
                            }
                          />
                        </div>
                      </div>

                      <div className="grid lg:grid-cols-12 gap-5">
                        <div className="lg:col-span-5">
                          <ImageUploadField
                            label="Cover / Figure / Architecture Image"
                            value={paper.imageUrl || ""}
                            onChange={(url) =>
                              updateField(
                                "researchPapers",
                                updateAtIndex(formData.researchPapers || [], idx, {
                                  imageUrl: url,
                                })
                              )
                            }
                            filenameHint={`research-${paper.title || idx + 1}`}
                            aspect="video"
                            helperText="Optional diagram, result chart, or cover"
                          />
                        </div>

                        <div className="lg:col-span-7 grid sm:grid-cols-2 gap-4 content-start">
                          <div className="sm:col-span-2 space-y-1.5">
                            <Label>Authors</Label>
                            <Input
                              placeholder="e.g. Arnob Dey, Dr. Jane Doe"
                              value={paper.authors}
                              onChange={(e) =>
                                updateField(
                                  "researchPapers",
                                  updateAtIndex(formData.researchPapers || [], idx, {
                                    authors: e.target.value,
                                  })
                                )
                              }
                            />
                          </div>
                          <div className="space-y-1.5">
                            <Label>Venue / Journal / Conference</Label>
                            <Input
                              placeholder="e.g. IEEE Access / arXiv / Thesis"
                              value={paper.venue}
                              onChange={(e) =>
                                updateField(
                                  "researchPapers",
                                  updateAtIndex(formData.researchPapers || [], idx, {
                                    venue: e.target.value,
                                  })
                                )
                              }
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                              <Label>Year</Label>
                              <Input
                                placeholder="2025"
                                value={paper.year}
                                onChange={(e) =>
                                  updateField(
                                    "researchPapers",
                                    updateAtIndex(formData.researchPapers || [], idx, {
                                      year: e.target.value,
                                    })
                                  )
                                }
                              />
                            </div>
                            <div className="space-y-1.5">
                              <Label>Status</Label>
                              <select
                                className="w-full border border-slate-200 px-3 py-3 rounded-xl bg-white text-xs font-semibold outline-none focus:border-indigo-400"
                                value={paper.status}
                                onChange={(e) =>
                                  updateField(
                                    "researchPapers",
                                    updateAtIndex(formData.researchPapers || [], idx, {
                                      status: e.target.value as ResearchStatus,
                                    })
                                  )
                                }
                              >
                                <option value="Published">Published</option>
                                <option value="Under Review">Under Review</option>
                                <option value="Preprint">Preprint</option>
                                <option value="Ongoing">Ongoing</option>
                                <option value="Thesis">Thesis</option>
                              </select>
                            </div>
                          </div>
                          <div className="space-y-1.5">
                            <Label>Paper / PDF URL</Label>
                            <Input
                              placeholder="https://arxiv.org/abs/..."
                              value={paper.paperUrl || ""}
                              onChange={(e) =>
                                updateField(
                                  "researchPapers",
                                  updateAtIndex(formData.researchPapers || [], idx, {
                                    paperUrl: e.target.value,
                                  })
                                )
                              }
                            />
                          </div>
                          <div className="space-y-1.5">
                            <Label>Code / Dataset URL</Label>
                            <Input
                              placeholder="https://github.com/..."
                              value={paper.codeUrl || ""}
                              onChange={(e) =>
                                updateField(
                                  "researchPapers",
                                  updateAtIndex(formData.researchPapers || [], idx, {
                                    codeUrl: e.target.value,
                                  })
                                )
                              }
                            />
                          </div>
                          <div className="space-y-1.5">
                            <Label>DOI (Optional)</Label>
                            <Input
                              placeholder="10.1109/..."
                              value={paper.doi || ""}
                              onChange={(e) =>
                                updateField(
                                  "researchPapers",
                                  updateAtIndex(formData.researchPapers || [], idx, {
                                    doi: e.target.value,
                                  })
                                )
                              }
                            />
                          </div>
                          <div className="space-y-1.5">
                            <Label>Tags (comma-separated)</Label>
                            <Input
                              placeholder="e.g. NLP, LLM, Healthcare"
                              value={(paper.tags || []).join(", ")}
                              onChange={(e) =>
                                updateField(
                                  "researchPapers",
                                  updateAtIndex(formData.researchPapers || [], idx, {
                                    tags: e.target.value
                                      .split(",")
                                      .map((t) => t.trim())
                                      .filter(Boolean),
                                  })
                                )
                              }
                            />
                          </div>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <Label>Abstract / Summary (Rich Text)</Label>
                        <RichTextEditor
                          value={paper.abstract}
                          onChange={(val) =>
                            updateField(
                              "researchPapers",
                              updateAtIndex(formData.researchPapers || [], idx, {
                                abstract: val,
                              })
                            )
                          }
                          placeholder="Write the problem statement, methodology, and key findings..."
                          height={140}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ════════ CERTIFICATIONS TAB ════════ */}
          {activeTab === "certs" && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                  <h2 className="font-display text-2xl font-bold text-slate-900">
                    Certifications
                  </h2>
                  <p className="text-xs text-slate-500">
                    Upload your certificate images directly (no need to paste URLs manually!).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    updateField("certifications", [
                      {
                        id: uid(),
                        title: "",
                        issuer: "",
                        date: "",
                        imageUrl: "",
                        link: "",
                      } as Certification,
                      ...formData.certifications,
                    ])
                  }
                  className="inline-flex items-center gap-2 bg-indigo-600 text-white text-xs font-bold px-5 py-3 rounded-xl hover:bg-indigo-700 shadow-md"
                >
                  <Plus size={16} /> Add Certificate
                </button>
              </div>

              <div className="grid gap-5">
                {formData.certifications.map((cert, idx) => (
                  <div
                    key={cert.id}
                    className="p-5 sm:p-6 border border-slate-200 rounded-2xl bg-slate-50/40 space-y-4"
                  >
                    <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-200/80">
                      <input
                        className="font-display font-bold text-lg bg-transparent outline-none flex-1 text-slate-900"
                        placeholder="Certificate Title (e.g. AWS Solutions Architect)"
                        value={cert.title}
                        onChange={(e) =>
                          updateField(
                            "certifications",
                            updateAtIndex(formData.certifications, idx, {
                              title: e.target.value,
                            })
                          )
                        }
                      />
                      <div className="flex items-center gap-1">
                        <OrderBtns
                          index={idx}
                          length={formData.certifications.length}
                          onMove={(dir) =>
                            updateField(
                              "certifications",
                              moveItem(formData.certifications, idx, dir)
                            )
                          }
                        />
                        <DeleteBtn
                          onClick={() =>
                            updateField(
                              "certifications",
                              removeById(formData.certifications, cert.id)
                            )
                          }
                        />
                      </div>
                    </div>

                    <div className="grid md:grid-cols-12 gap-5 items-start">
                      <div className="md:col-span-5">
                        <ImageUploadField
                          label="Certificate Image"
                          value={cert.imageUrl}
                          onChange={(url) =>
                            updateField(
                              "certifications",
                              updateAtIndex(formData.certifications, idx, {
                                imageUrl: url,
                              })
                            )
                          }
                          filenameHint={`cert-${cert.title || idx + 1}`}
                          aspect="video"
                          helperText="Upload badge or full certificate image"
                        />
                      </div>

                      <div className="md:col-span-7 space-y-4">
                        <div className="grid sm:grid-cols-2 gap-4">
                          <div className="space-y-1.5">
                            <Label>Issuer / Organization</Label>
                            <Input
                              placeholder="e.g. Google, Coursera, AWS"
                              value={cert.issuer}
                              onChange={(e) =>
                                updateField(
                                  "certifications",
                                  updateAtIndex(formData.certifications, idx, {
                                    issuer: e.target.value,
                                  })
                                )
                              }
                            />
                          </div>
                          <div className="space-y-1.5">
                            <Label>Issue Date</Label>
                            <Input
                              placeholder="e.g. Jan 2025"
                              value={cert.date}
                              onChange={(e) =>
                                updateField(
                                  "certifications",
                                  updateAtIndex(formData.certifications, idx, {
                                    date: e.target.value,
                                  })
                                )
                              }
                            />
                          </div>
                        </div>
                        <div className="space-y-1.5">
                          <Label>Verification URL (Optional)</Label>
                          <Input
                            placeholder="https://coursera.org/verify/..."
                            value={cert.link}
                            onChange={(e) =>
                              updateField(
                                "certifications",
                                updateAtIndex(formData.certifications, idx, {
                                  link: e.target.value,
                                })
                              )
                            }
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ════════ BLOGS TAB ════════ */}
          {activeTab === "blogs" && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                  <h2 className="font-display text-2xl font-bold text-slate-900">
                    Technical Writings
                  </h2>
                  <p className="text-xs text-slate-500">
                    Upload cover images and write rich summaries for your articles.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    updateField("blogs", [
                      {
                        id: uid(),
                        title: "New Article",
                        excerpt: "",
                        imageUrl: "",
                        date: new Date().toLocaleDateString("en-US", {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                        }),
                        link: "",
                      } as Blog,
                      ...formData.blogs,
                    ])
                  }
                  className="inline-flex items-center gap-2 bg-indigo-600 text-white text-xs font-bold px-5 py-3 rounded-xl hover:bg-indigo-700 shadow-md"
                >
                  <Plus size={16} /> New Article
                </button>
              </div>

              <div className="space-y-6">
                {formData.blogs.map((b, idx) => (
                  <div
                    key={b.id}
                    className="p-5 sm:p-6 border border-slate-200 rounded-2xl bg-slate-50/40 space-y-5"
                  >
                    <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-200/80">
                      <input
                        className="font-display font-bold text-lg bg-transparent outline-none flex-1 text-slate-900"
                        value={b.title}
                        placeholder="Article Title"
                        onChange={(e) =>
                          updateField(
                            "blogs",
                            updateAtIndex(formData.blogs, idx, { title: e.target.value })
                          )
                        }
                      />
                      <div className="flex items-center gap-1">
                        <OrderBtns
                          index={idx}
                          length={formData.blogs.length}
                          onMove={(dir) => updateField("blogs", moveItem(formData.blogs, idx, dir))}
                        />
                        <DeleteBtn
                          onClick={() => updateField("blogs", removeById(formData.blogs, b.id))}
                        />
                      </div>
                    </div>

                    <div className="grid md:grid-cols-12 gap-5 items-start">
                      <div className="md:col-span-5">
                        <ImageUploadField
                          label="Cover Image"
                          value={b.imageUrl}
                          onChange={(url) =>
                            updateField(
                              "blogs",
                              updateAtIndex(formData.blogs, idx, { imageUrl: url })
                            )
                          }
                          filenameHint={`blog-${b.title || idx + 1}`}
                          aspect="video"
                        />
                      </div>
                      <div className="md:col-span-7 space-y-4">
                        <div className="space-y-1.5">
                          <Label>Publish Date</Label>
                          <Input
                            value={b.date}
                            placeholder="e.g. Mar 2025"
                            onChange={(e) =>
                              updateField(
                                "blogs",
                                updateAtIndex(formData.blogs, idx, { date: e.target.value })
                              )
                            }
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label>Article Link (Medium / Dev.to / Hashnode)</Label>
                          <Input
                            value={b.link || ""}
                            placeholder="https://medium.com/..."
                            onChange={(e) =>
                              updateField(
                                "blogs",
                                updateAtIndex(formData.blogs, idx, { link: e.target.value })
                              )
                            }
                          />
                        </div>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label>Excerpt / Summary (Rich Text)</Label>
                      <RichTextEditor
                        value={b.excerpt}
                        onChange={(val) =>
                          updateField(
                            "blogs",
                            updateAtIndex(formData.blogs, idx, { excerpt: val })
                          )
                        }
                        placeholder="Short summary of the article..."
                        height={130}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ════════ TECH STACKS TAB ════════ */}
          {activeTab === "stacks" && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                  <h2 className="font-display text-2xl font-bold text-slate-900">Tech Stacks</h2>
                  <p className="text-xs text-slate-500">
                    Choose dot colors and categories so visitors can filter your skills on the home page.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    updateField("skills", [
                      ...formData.skills,
                      {
                        id: uid(),
                        name: "",
                        icon: "bg-indigo-500",
                        category: "Frontend",
                        docUrl: "",
                      } as Skill,
                    ])
                  }
                  className="inline-flex items-center gap-2 bg-indigo-600 text-white text-xs font-bold px-5 py-3 rounded-xl hover:bg-indigo-700 shadow-md"
                >
                  <Plus size={16} /> Add Skill
                </button>
              </div>

              <datalist id="skill-categories">
                {SKILL_CATEGORIES.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>

              <div className="grid gap-3.5">
                {formData.skills.map((s, idx) => (
                  <div
                    key={s.id}
                    className="p-4 border border-slate-200 rounded-2xl bg-slate-50/40 space-y-3"
                  >
                    <div className="grid md:grid-cols-12 gap-3 items-center">
                      <div className="md:col-span-3 space-y-1">
                        <Label>Skill Name</Label>
                        <Input
                          value={s.name}
                          placeholder="e.g. Next.js"
                          onChange={(e) =>
                            updateField(
                              "skills",
                              updateAtIndex(formData.skills, idx, { name: e.target.value })
                            )
                          }
                        />
                      </div>
                      <div className="md:col-span-3 space-y-1">
                        <Label>Category</Label>
                        <Input
                          list="skill-categories"
                          value={s.category || ""}
                          placeholder="e.g. Frontend"
                          onChange={(e) =>
                            updateField(
                              "skills",
                              updateAtIndex(formData.skills, idx, { category: e.target.value })
                            )
                          }
                        />
                      </div>
                      <div className="md:col-span-4 space-y-1">
                        <Label>Documentation URL</Label>
                        <Input
                          value={s.docUrl}
                          placeholder="https://nextjs.org/docs"
                          onChange={(e) =>
                            updateField(
                              "skills",
                              updateAtIndex(formData.skills, idx, { docUrl: e.target.value })
                            )
                          }
                        />
                      </div>
                      <div className="md:col-span-2 flex items-end justify-end gap-1 pt-4">
                        <OrderBtns
                          index={idx}
                          length={formData.skills.length}
                          onMove={(dir) => updateField("skills", moveItem(formData.skills, idx, dir))}
                        />
                        <DeleteBtn
                          onClick={() => updateField("skills", removeById(formData.skills, s.id))}
                        />
                      </div>
                    </div>

                    {/* Color Swatches */}
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mr-1">
                        Accent Dot:
                      </span>
                      {SKILL_COLORS.map((c) => (
                        <button
                          key={c.value}
                          type="button"
                          onClick={() =>
                            updateField(
                              "skills",
                              updateAtIndex(formData.skills, idx, { icon: c.value })
                            )
                          }
                          title={c.label}
                          className={`w-5 h-5 rounded-full ${c.value} transition-transform ${
                            s.icon === c.value
                              ? "scale-125 ring-2 ring-offset-2 ring-indigo-500"
                              : "opacity-65 hover:opacity-100"
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ════════ CONTACT TAB ════════ */}
          {activeTab === "contact" && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                  <h2 className="font-display text-2xl font-bold text-slate-900">
                    Contact Details
                  </h2>
                  <p className="text-xs text-slate-500">
                    Add, edit, reorder, or remove the contact cards shown on your portfolio.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    updateField("contactDetails", [
                      ...formData.contactDetails,
                      { id: uid(), icon: "mail", label: "Email", value: "" } as ContactDetail,
                    ])
                  }
                  className="inline-flex items-center gap-2 bg-indigo-600 text-white text-xs font-bold px-5 py-3 rounded-xl hover:bg-indigo-700 shadow-md"
                >
                  <Plus size={16} /> Add Contact
                </button>
              </div>

              <div className="grid gap-4">
                {formData.contactDetails.map((detail, idx) => (
                  <div
                    key={detail.id}
                    className="p-4 sm:p-5 border border-slate-200 rounded-2xl bg-slate-50/40 grid md:grid-cols-12 gap-4 items-end"
                  >
                    <div className="md:col-span-3 space-y-1.5">
                      <Label>Icon Type</Label>
                      <select
                        className="w-full border border-slate-200 px-3.5 py-3 rounded-xl bg-white text-sm outline-none focus:border-indigo-400"
                        value={detail.icon}
                        onChange={(e) =>
                          updateField(
                            "contactDetails",
                            updateAtIndex(formData.contactDetails, idx, {
                              icon: e.target.value as ContactDetail["icon"],
                            })
                          )
                        }
                      >
                        <option value="mail">Email</option>
                        <option value="phone">Phone</option>
                        <option value="map-pin">Location</option>
                        <option value="globe">Website</option>
                      </select>
                    </div>
                    <div className="md:col-span-3 space-y-1.5">
                      <Label>Label</Label>
                      <Input
                        value={detail.label}
                        placeholder="e.g. Email"
                        onChange={(e) =>
                          updateField(
                            "contactDetails",
                            updateAtIndex(formData.contactDetails, idx, { label: e.target.value })
                          )
                        }
                      />
                    </div>
                    <div className="md:col-span-4 space-y-1.5">
                      <Label>Value</Label>
                      <div className="relative">
                        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                          {detail.icon === "phone" ? (
                            <Phone size={14} />
                          ) : detail.icon === "map-pin" ? (
                            <MapPin size={14} />
                          ) : detail.icon === "globe" ? (
                            <Globe size={14} />
                          ) : (
                            <Mail size={14} />
                          )}
                        </span>
                        <Input
                          className="!pl-9 font-semibold"
                          value={detail.value}
                          onChange={(e) =>
                            updateField(
                              "contactDetails",
                              updateAtIndex(formData.contactDetails, idx, { value: e.target.value })
                            )
                          }
                        />
                      </div>
                    </div>
                    <div className="md:col-span-2 flex justify-end gap-1">
                      <OrderBtns
                        index={idx}
                        length={formData.contactDetails.length}
                        onMove={(dir) =>
                          updateField(
                            "contactDetails",
                            moveItem(formData.contactDetails, idx, dir)
                          )
                        }
                      />
                      <DeleteBtn
                        onClick={() =>
                          updateField(
                            "contactDetails",
                            removeById(formData.contactDetails, detail.id)
                          )
                        }
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ════════ EXPERIENCE & EDUCATION TAB ════════ */}
          {activeTab === "exp" && (
            <div className="space-y-10">
              {/* Experience */}
              <div className="space-y-5">
                <div className="flex justify-between items-center gap-4">
                  <h2 className="font-display text-2xl font-bold text-slate-900 flex items-center gap-2.5">
                    <Briefcase className="text-indigo-600" size={22} /> Experience
                  </h2>
                  <button
                    type="button"
                    onClick={() =>
                      updateField("experiences", [
                        {
                          id: uid(),
                          role: "",
                          company: "",
                          duration: "",
                          description: "",
                        } as Experience,
                        ...formData.experiences,
                      ])
                    }
                    className="inline-flex items-center gap-1.5 bg-indigo-600 text-white text-xs font-bold px-4 py-2.5 rounded-xl hover:bg-indigo-700"
                  >
                    <Plus size={15} /> Add Experience
                  </button>
                </div>
                {formData.experiences.map((exp, idx) => (
                  <div
                    key={exp.id}
                    className="p-5 sm:p-6 border border-slate-200 rounded-2xl bg-slate-50/40 space-y-4"
                  >
                    <div className="flex justify-between items-center gap-3 pb-3 border-b border-slate-200/80">
                      <input
                        className="font-display font-bold text-lg bg-transparent outline-none flex-1 text-slate-900"
                        placeholder="Job Title / Role"
                        value={exp.role}
                        onChange={(e) =>
                          updateField(
                            "experiences",
                            updateAtIndex(formData.experiences, idx, { role: e.target.value })
                          )
                        }
                      />
                      <div className="flex items-center gap-1">
                        <OrderBtns
                          index={idx}
                          length={formData.experiences.length}
                          onMove={(dir) =>
                            updateField("experiences", moveItem(formData.experiences, idx, dir))
                          }
                        />
                        <DeleteBtn
                          onClick={() =>
                            updateField("experiences", removeById(formData.experiences, exp.id))
                          }
                        />
                      </div>
                    </div>
                    <div className="grid md:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <Label>Company</Label>
                        <Input
                          placeholder="e.g. Acme Labs"
                          value={exp.company}
                          onChange={(e) =>
                            updateField(
                              "experiences",
                              updateAtIndex(formData.experiences, idx, { company: e.target.value })
                            )
                          }
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label>Duration</Label>
                        <Input
                          placeholder="e.g. Jan 2023 – Present"
                          value={exp.duration}
                          onChange={(e) =>
                            updateField(
                              "experiences",
                              updateAtIndex(formData.experiences, idx, { duration: e.target.value })
                            )
                          }
                        />
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <Label>Description (Rich Text)</Label>
                      <RichTextEditor
                        value={exp.description}
                        onChange={(val) =>
                          updateField(
                            "experiences",
                            updateAtIndex(formData.experiences, idx, { description: val })
                          )
                        }
                        placeholder="Describe your role, impact, and key achievements..."
                        height={160}
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* Education */}
              <div className="space-y-5 pt-8 border-t border-slate-200">
                <div className="flex justify-between items-center gap-4">
                  <h2 className="font-display text-2xl font-bold text-slate-900 flex items-center gap-2.5">
                    <GraduationCap className="text-indigo-600" size={22} /> Education
                  </h2>
                  <button
                    type="button"
                    onClick={() =>
                      updateField("education", [
                        {
                          id: uid(),
                          degree: "",
                          school: "",
                          year: "",
                          achievements: [],
                        } as Education,
                        ...formData.education,
                      ])
                    }
                    className="inline-flex items-center gap-1.5 bg-indigo-600 text-white text-xs font-bold px-4 py-2.5 rounded-xl hover:bg-indigo-700"
                  >
                    <Plus size={15} /> Add Education
                  </button>
                </div>
                {formData.education.map((edu, idx) => (
                  <div
                    key={edu.id}
                    className="p-5 sm:p-6 border border-slate-200 rounded-2xl bg-slate-50/40 space-y-4"
                  >
                    <div className="flex justify-between items-center gap-3 pb-3 border-b border-slate-200/80">
                      <input
                        className="font-display font-bold text-lg bg-transparent outline-none flex-1 text-slate-900"
                        placeholder="Degree / Program"
                        value={edu.degree}
                        onChange={(e) =>
                          updateField(
                            "education",
                            updateAtIndex(formData.education, idx, { degree: e.target.value })
                          )
                        }
                      />
                      <div className="flex items-center gap-1">
                        <OrderBtns
                          index={idx}
                          length={formData.education.length}
                          onMove={(dir) =>
                            updateField("education", moveItem(formData.education, idx, dir))
                          }
                        />
                        <DeleteBtn
                          onClick={() =>
                            updateField("education", removeById(formData.education, edu.id))
                          }
                        />
                      </div>
                    </div>
                    <div className="grid md:grid-cols-3 gap-4">
                      <div className="space-y-1.5">
                        <Label>School / University</Label>
                        <Input
                          placeholder="e.g. BRAC University"
                          value={edu.school}
                          onChange={(e) =>
                            updateField(
                              "education",
                              updateAtIndex(formData.education, idx, { school: e.target.value })
                            )
                          }
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label>Year</Label>
                        <Input
                          placeholder="e.g. 2020 – 2024"
                          value={edu.year}
                          onChange={(e) =>
                            updateField(
                              "education",
                              updateAtIndex(formData.education, idx, { year: e.target.value })
                            )
                          }
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label>CGPA / Grade / Honors</Label>
                        <Input
                          placeholder="e.g. 3.85 / 4.00 • Dean's List"
                          value={edu.gpa || ""}
                          onChange={(e) =>
                            updateField(
                              "education",
                              updateAtIndex(formData.education, idx, { gpa: e.target.value })
                            )
                          }
                        />
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <Label>Achievements (one per line)</Label>
                      <TextArea
                        rows={3}
                        value={edu.achievements.join("\n")}
                        onChange={(e) =>
                          updateField(
                            "education",
                            updateAtIndex(formData.education, idx, {
                              achievements: e.target.value.split("\n"),
                            })
                          )
                        }
                        placeholder="Dean's List 2023&#10;Best Capstone Project"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
