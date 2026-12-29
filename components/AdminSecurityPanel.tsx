"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  ShieldCheck,
  Fingerprint,
  Lock,
  Trash2,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Mail,
  Laptop,
  Clock,
  ShieldAlert,
  KeyRound,
} from "lucide-react";

interface PasskeyItem {
  id: string;
  deviceName: string;
  deviceType: string;
  backedUp: boolean;
  rpID: string;
  matchesCurrentDomain: boolean;
  createdAt: string;
  lastUsedAt: string | null;
}

interface SecurityEventItem {
  timestamp: string;
  status: string;
  method: string;
  ip: string;
  location: string;
  device: string;
  browser: string;
  os: string;
  note?: string;
}

interface SecurityResponse {
  success: boolean;
  currentRpID: string;
  maskedEmail: string;
  strictPasskeyLock: boolean;
  passkeys: PasskeyItem[];
  loginHistory: SecurityEventItem[];
}

function formatDhaka(iso: string): string {
  try {
    return new Date(iso).toLocaleString("en-GB", {
      timeZone: "Asia/Dhaka",
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  } catch {
    return iso;
  }
}

const STATUS_BADGES: Record<string, { label: string; cls: string }> = {
  success: { label: "Verified Login", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  passkey_added: { label: "Passkey Added", cls: "bg-indigo-50 text-indigo-700 border-indigo-200" },
  passkey_removed: { label: "Passkey Removed", cls: "bg-amber-50 text-amber-700 border-amber-200" },
  lock_changed: { label: "Policy Changed", cls: "bg-sky-50 text-sky-700 border-sky-200" },
  failed_password: { label: "Wrong Password", cls: "bg-rose-50 text-rose-700 border-rose-200" },
  failed_otp: { label: "Wrong 2FA Code", cls: "bg-rose-50 text-rose-700 border-rose-200" },
  failed_passkey: { label: "Passkey Failed", cls: "bg-rose-50 text-rose-700 border-rose-200" },
  blocked_device: { label: "Blocked Device", cls: "bg-rose-100 text-rose-800 border-rose-300" },
  recovery_started: { label: "Recovery Sent", cls: "bg-amber-50 text-amber-800 border-amber-300" },
  recovery_success: { label: "Account Recovered", cls: "bg-emerald-100 text-emerald-800 border-emerald-300" },
  recovery_cancelled: { label: "Recovery Killed", cls: "bg-rose-100 text-rose-800 border-rose-300" },
};

const AdminSecurityPanel: React.FC = () => {
  const [data, setData] = useState<SecurityResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [deviceLabel, setDeviceLabel] = useState("");
  const [isRegistering, setIsRegistering] = useState(false);
  const [isTogglingLock, setIsTogglingLock] = useState(false);
  const [notice, setNotice] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const loadSecurity = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/auth/admin/security", {
        credentials: "include",
        cache: "no-store",
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setData(json);
      } else {
        setNotice({ type: "err", text: json.error || "Failed to load security status." });
      }
    } catch {
      setNotice({ type: "err", text: "Network error loading security settings." });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSecurity();
  }, [loadSecurity]);

  const handleRegisterPasskey = async () => {
    setNotice(null);
    setIsRegistering(true);
    try {
      const { startRegistration, browserSupportsWebAuthn } = await import(
        "@simplewebauthn/browser"
      );
      if (!browserSupportsWebAuthn()) {
        setNotice({
          type: "err",
          text: "Your current browser does not support WebAuthn Fingerprint / Passkeys.",
        });
        return;
      }

      const optRes = await fetch("/api/auth/admin/passkey/register-options", {
        method: "POST",
        credentials: "include",
      });
      const optJson = await optRes.json();
      if (!optRes.ok || !optJson.success) {
        setNotice({
          type: "err",
          text: optJson.error || "Could not start passkey registration.",
        });
        return;
      }

      const attestation = await startRegistration({ optionsJSON: optJson.options });

      let visitorId = "";
      try {
        visitorId = window.localStorage.getItem("ad_portfolio_vid") || "";
      } catch {
        visitorId = "";
      }

      const verifyRes = await fetch("/api/auth/admin/passkey/register-verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          response: attestation,
          deviceName: deviceLabel.trim(),
          visitorId,
        }),
        credentials: "include",
      });
      const verifyJson = await verifyRes.json();

      if (verifyRes.ok && verifyJson.success) {
        try {
          window.localStorage.setItem("ad_owner_device", "1");
        } catch {
          // ignore
        }
        setDeviceLabel("");
        setNotice({
          type: "ok",
          text: `Fingerprint / Passkey "${verifyJson.passkey.deviceName}" registered! Strict Device Lock is now active so untrusted devices are blocked.`,
        });
        await loadSecurity();
      } else {
        setNotice({
          type: "err",
          text: verifyJson.error || "Passkey verification failed.",
        });
      }
    } catch (err) {
      const msg = (err as Error)?.message || "";
      setNotice({
        type: "err",
        text:
          msg.toLowerCase().includes("cancel") || msg.includes("NotAllowedError")
            ? "Registration cancelled on device prompt."
            : msg || "Could not register passkey on this device.",
      });
    } finally {
      setIsRegistering(false);
    }
  };

  const handleToggleStrictLock = async (next: boolean) => {
    setNotice(null);
    setIsTogglingLock(true);
    try {
      const res = await fetch("/api/auth/admin/security", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ strictPasskeyLock: next }),
        credentials: "include",
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setNotice({
          type: "ok",
          text: next
            ? "Strict Device Lock ENABLED — only registered Fingerprint / Passkey devices can log in."
            : "Strict Device Lock disabled — Email 2FA OTP fallback is allowed.",
        });
        await loadSecurity();
      } else {
        setNotice({ type: "err", text: json.error || "Could not update policy." });
      }
    } finally {
      setIsTogglingLock(false);
    }
  };

  const handleDeletePasskey = async (pk: PasskeyItem) => {
    const ok = window.confirm(
      `Remove passkey "${pk.deviceName}"? That device will no longer be able to unlock Admin with fingerprint.`
    );
    if (!ok) return;

    setNotice(null);
    const res = await fetch(
      `/api/auth/admin/security?id=${encodeURIComponent(pk.id)}`,
      { method: "DELETE", credentials: "include" }
    );
    const json = await res.json();
    if (res.ok && json.success) {
      setNotice({ type: "ok", text: `Passkey "${pk.deviceName}" revoked.` });
      await loadSecurity();
    } else {
      setNotice({ type: "err", text: json.error || "Failed to remove passkey." });
    }
  };

  const domainPasskeys = (data?.passkeys || []).filter(
    (p) => p.matchesCurrentDomain
  );

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900 flex items-center gap-2.5">
            <ShieldCheck size={22} className="text-indigo-600" />
            Security, 2-Step Verification &amp; Passkeys
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Protect your private admin workspace with Email 2FA, Hardware Fingerprint / Passkeys (Windows Hello, Touch ID, Face ID, Android Biometrics), and Strict Device Lock.
          </p>
        </div>
        <button
          type="button"
          onClick={loadSecurity}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-bold self-start"
        >
          <RefreshCw size={13} className={loading ? "animate-spin" : ""} /> Refresh
        </button>
      </div>

      {notice && (
        <div
          className={`p-4 rounded-2xl border text-xs font-semibold flex items-start gap-2.5 ${
            notice.type === "ok"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-700"
          }`}
        >
          {notice.type === "ok" ? (
            <CheckCircle2 size={16} className="shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle size={16} className="shrink-0 mt-0.5" />
          )}
          <span>{notice.text}</span>
        </div>
      )}

      {loading && !data ? (
        <div className="py-16 text-center">
          <RefreshCw size={24} className="animate-spin text-indigo-600 mx-auto" />
        </div>
      ) : data ? (
        <>
          {/* 3 Security Layers Overview */}
          <div className="grid md:grid-cols-3 gap-4">
            <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-1.5">
              <div className="flex items-center justify-between text-emerald-700">
                <span className="text-[10px] font-bold uppercase tracking-wider">
                  Layer 1 · Secret URL + Password
                </span>
                <Lock size={15} />
              </div>
              <p className="text-sm font-bold text-slate-900">Active &amp; Rate-Limited</p>
              <p className="text-[11px] text-slate-600">
                Hidden route, timing-safe password check, 5 attempts / 15 min limit.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-indigo-50/70 border border-indigo-200 space-y-1.5">
              <div className="flex items-center justify-between text-indigo-700">
                <span className="text-[10px] font-bold uppercase tracking-wider">
                  Layer 2 · Email 2FA OTP
                </span>
                <Mail size={15} />
              </div>
              <p className="text-sm font-bold text-slate-900">{data.maskedEmail}</p>
              <p className="text-[11px] text-slate-600">
                6-digit single-use code (5 min expiry) delivered via Resend.
              </p>
            </div>

            <div
              className={`p-4 rounded-2xl border space-y-1.5 ${
                domainPasskeys.length > 0 && data.strictPasskeyLock
                  ? "bg-emerald-50/80 border-emerald-300"
                  : "bg-amber-50/70 border-amber-200"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-700">
                  Layer 3 · Fingerprint / Passkey
                </span>
                <Fingerprint size={16} className="text-indigo-600" />
              </div>
              <p className="text-sm font-bold text-slate-900">
                {domainPasskeys.length > 0
                  ? `${domainPasskeys.length} Trusted Device${domainPasskeys.length > 1 ? "s" : ""} (${data.currentRpID})`
                  : `Not Registered Yet (${data.currentRpID})`}
              </p>
              <p className="text-[11px] text-slate-600">
                {domainPasskeys.length > 0 && data.strictPasskeyLock
                  ? "Strict Device Lock ON — other devices are blocked!"
                  : "Register your device fingerprint below to lock out other devices."}
              </p>
            </div>
          </div>

          {/* Register New Fingerprint / Passkey Box */}
          <div className="p-6 rounded-2xl bg-gradient-to-br from-indigo-50/70 via-white to-cyan-50/60 border border-indigo-200/80 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-md shadow-indigo-600/20">
                <Fingerprint size={22} />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Register This Device&apos;s Fingerprint / Passkey
                </h3>
                <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                  Works with <strong>Windows Hello (Fingerprint / PIN / Face)</strong>,{" "}
                  <strong>Mac Touch ID</strong>, <strong>Android Fingerprint</strong>, and{" "}
                  <strong>iPhone Face ID</strong>. The cryptographic private key stays locked inside your device hardware and can never be copied to another computer.
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={deviceLabel}
                onChange={(e) => setDeviceLabel(e.target.value)}
                placeholder="Device nickname (e.g. Arnob's Windows Laptop or Phone)"
                className="flex-1 border border-slate-200 px-4 py-3 rounded-xl bg-white text-sm text-slate-900 outline-none focus:ring-2 ring-indigo-500/20 focus:border-indigo-400"
              />
              <button
                type="button"
                disabled={isRegistering}
                onClick={handleRegisterPasskey}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md shadow-indigo-600/20 transition-all disabled:opacity-60 shrink-0"
              >
                {isRegistering ? (
                  <RefreshCw size={15} className="animate-spin" />
                ) : (
                  <Fingerprint size={16} />
                )}
                {isRegistering
                  ? "Waiting for Device Biometric…"
                  : "Add Fingerprint / Passkey"}
              </button>
            </div>
            <p className="text-[11px] text-slate-500">
              Current domain scope: <code className="font-mono font-bold text-indigo-700">{data.currentRpID}</code>.{" "}
              Note: Register your fingerprint once on <code className="font-mono">localhost</code> for local testing, and once on <code className="font-mono">www.arnobdey.me</code> after deploying (you can also register your phone as a backup device!).
            </p>
          </div>

          {/* Strict Passkey-Only Device Lock Toggle */}
          <div className="p-5 rounded-2xl border border-slate-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <ShieldAlert size={16} className="text-rose-600" />
                Strict Device Lock (Block All Other Devices)
              </p>
              <p className="text-xs text-slate-500 max-w-2xl">
                When enabled, <strong>Email OTP login is disabled</strong> and ONLY devices with a registered Fingerprint / Passkey can complete Step 2. Even if someone steals your secret link AND password, they cannot log in from another laptop or phone.
              </p>
            </div>

            <label className="inline-flex items-center gap-3 cursor-pointer shrink-0 select-none">
              <input
                type="checkbox"
                disabled={isTogglingLock || domainPasskeys.length === 0}
                checked={data.strictPasskeyLock && domainPasskeys.length > 0}
                onChange={(e) => handleToggleStrictLock(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-12 h-6 bg-slate-300 rounded-full peer peer-checked:bg-emerald-600 peer-disabled:opacity-40 relative transition-colors after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-6" />
              <span className="text-xs font-bold text-slate-800">
                {data.strictPasskeyLock && domainPasskeys.length > 0 ? "LOCKED ON" : "OFF"}
              </span>
            </label>
          </div>

          {/* Registered Passkey Devices List */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <KeyRound size={15} className="text-indigo-600" />
              Registered Trusted Devices ({data.passkeys.length})
            </h3>

            {data.passkeys.length > 0 ? (
              <div className="space-y-2.5">
                {data.passkeys.map((pk) => (
                  <div
                    key={pk.id}
                    className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-9 h-9 rounded-xl bg-white border border-slate-200 text-indigo-600 flex items-center justify-center shrink-0">
                        <Laptop size={16} />
                      </div>
                      <div className="space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-slate-900">
                            {pk.deviceName}
                          </span>
                          <span
                            className={`text-[10px] font-mono px-2 py-0.5 rounded-md font-bold ${
                              pk.matchesCurrentDomain
                                ? "bg-emerald-100 text-emerald-700"
                                : "bg-slate-200 text-slate-600"
                            }`}
                          >
                            {pk.rpID}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 font-mono">
                          Added: {formatDhaka(pk.createdAt)}
                          {pk.lastUsedAt ? ` · Last used: ${formatDhaka(pk.lastUsedAt)}` : ""}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDeletePasskey(pk)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-rose-600 hover:bg-rose-50 border border-rose-200 text-xs font-bold self-start sm:self-center transition-colors"
                    >
                      <Trash2 size={13} /> Revoke
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-6 rounded-2xl border border-dashed border-slate-300 text-center text-xs text-slate-500">
                No Fingerprint / Passkey registered yet. Click &ldquo;Add Fingerprint / Passkey&rdquo; above to bind this device!
              </div>
            )}
          </div>

          {/* Admin Login & Security Audit History */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Clock size={15} className="text-indigo-600" />
              Admin Security Audit Log (Recent Attempts)
            </h3>

            {data.loginHistory.length > 0 ? (
              <div className="rounded-2xl border border-slate-200 overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      <th className="py-3 px-4">Time (Dhaka)</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Method / Note</th>
                      <th className="py-3 px-4">Location &amp; IP</th>
                      <th className="py-3 px-4">Device</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.loginHistory.map((ev, idx) => {
                      const badge = STATUS_BADGES[ev.status] || {
                        label: ev.status,
                        cls: "bg-slate-100 text-slate-700 border-slate-200",
                      };
                      return (
                        <tr key={`${ev.timestamp}-${idx}`} className="hover:bg-slate-50/70">
                          <td className="py-3 px-4 whitespace-nowrap font-mono text-[11px] text-slate-600">
                            {formatDhaka(ev.timestamp)}
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <span
                              className={`inline-flex px-2.5 py-0.5 rounded-lg border text-[10px] font-bold ${badge.cls}`}
                            >
                              {badge.label}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-semibold text-slate-800">{ev.method}</div>
                            {ev.note && (
                              <div className="text-[11px] text-slate-500">{ev.note}</div>
                            )}
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <div className="text-slate-700">{ev.location}</div>
                            <div className="font-mono text-[10px] text-slate-400">{ev.ip}</div>
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap text-slate-600">
                            {ev.device} · {ev.browser} ({ev.os})
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-xs text-slate-400">No admin login events recorded yet.</p>
            )}
          </div>
        </>
      ) : null}
    </div>
  );
};

export default AdminSecurityPanel;
