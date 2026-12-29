import crypto from "node:crypto";
import { NextRequest } from "next/server";
import { getDb } from "@/lib/mongodb";
import { getClientIp } from "@/lib/rate-limit";
import { parseUserAgent, resolveCountryName } from "@/lib/analytics";

const SECURITY_COLLECTION =
  process.env.MONGODB_SECURITY_COLLECTION || "admin_security";
const SECURITY_DOC_ID = "admin_security_config";

export interface StoredPasskey {
  id: string; // Base64URL credential ID
  publicKey: string; // Base64 encoded Uint8Array
  counter: number;
  transports: string[];
  deviceName: string;
  deviceType: string;
  backedUp: boolean;
  rpID: string;
  createdAt: Date;
  lastUsedAt?: Date;
}

export interface PendingOtpState {
  challengeId: string;
  codeHash: string;
  expiresAt: Date;
  attempts: number;
  createdAt: Date;
}

export interface PendingRecoveryState {
  challengeId: string;
  codeHash: string;
  cancelTokenHash: string;
  expiresAt: Date;
  attempts: number;
  createdAt: Date;
}

export interface PendingWebAuthnChallenge {
  challenge: string;
  type: "register" | "authenticate";
  rpID: string;
  expiresAt: Date;
}

export interface AdminSecurityEvent {
  timestamp: Date;
  status:
    | "success"
    | "failed_password"
    | "failed_otp"
    | "failed_passkey"
    | "blocked_device"
    | "passkey_added"
    | "passkey_removed"
    | "lock_changed"
    | "recovery_started"
    | "recovery_success"
    | "recovery_cancelled";
  method: string;
  ip: string;
  location: string;
  device: string;
  browser: string;
  os: string;
  note?: string;
}

export interface AdminSecurityDoc {
  doc_id: string;
  passkeys: StoredPasskey[];
  strictPasskeyLock: boolean;
  ignoredVisitorIds: string[];
  pendingOtp: PendingOtpState | null;
  pendingRecovery: PendingRecoveryState | null;
  pendingWebAuthn: PendingWebAuthnChallenge | null;
  loginHistory: AdminSecurityEvent[];
  updatedAt: Date;
}

export async function getSecurityDoc(): Promise<AdminSecurityDoc> {
  const db = await getDb();
  const col = db.collection<AdminSecurityDoc>(SECURITY_COLLECTION);
  const existing = await col.findOne({ doc_id: SECURITY_DOC_ID });
  if (existing) {
    return {
      ...existing,
      passkeys: Array.isArray(existing.passkeys) ? existing.passkeys : [],
      strictPasskeyLock: Boolean(existing.strictPasskeyLock),
      ignoredVisitorIds: Array.isArray(existing.ignoredVisitorIds)
        ? existing.ignoredVisitorIds
        : [],
      pendingOtp: existing.pendingOtp || null,
      pendingRecovery: existing.pendingRecovery || null,
      pendingWebAuthn: existing.pendingWebAuthn || null,
      loginHistory: Array.isArray(existing.loginHistory)
        ? existing.loginHistory
        : [],
    };
  }

  const fresh: AdminSecurityDoc = {
    doc_id: SECURITY_DOC_ID,
    passkeys: [],
    strictPasskeyLock: false,
    ignoredVisitorIds: [],
    pendingOtp: null,
    pendingRecovery: null,
    pendingWebAuthn: null,
    loginHistory: [],
    updatedAt: new Date(),
  };
  await col.updateOne(
    { doc_id: SECURITY_DOC_ID },
    { $setOnInsert: fresh },
    { upsert: true }
  );
  return fresh;
}

export async function updateSecurityDoc(
  update: Record<string, unknown>
): Promise<void> {
  const db = await getDb();
  const col = db.collection<AdminSecurityDoc>(SECURITY_COLLECTION);
  await col.updateOne(
    { doc_id: SECURITY_DOC_ID },
    {
      ...update,
      $set: {
        ...((update.$set as Record<string, unknown>) || {}),
        doc_id: SECURITY_DOC_ID,
        updatedAt: new Date(),
      },
    },
    { upsert: true }
  );
}

/**
 * Constant-time password verification to prevent timing side-channel attacks.
 */
export function verifyAdminPassword(input: string, expected: string): boolean {
  const a = Buffer.from(String(input || ""), "utf8");
  const b = Buffer.from(String(expected || ""), "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function hashOtp(code: string, challengeId: string): string {
  const secret =
    process.env.ADMIN_JWT_SECRET || process.env.ADMIN_PASSWORD || "otp-salt";
  return crypto
    .createHmac("sha256", secret)
    .update(`${challengeId}:${code.trim()}`)
    .digest("hex");
}

export function generateSixDigitOtp(): string {
  return String(crypto.randomInt(100000, 1000000));
}

export function maskEmail(email: string): string {
  const [user, domain] = (email || "").split("@");
  if (!user || !domain) return "your admin email";
  const prefix = user.slice(0, 2);
  return `${prefix}${"*".repeat(Math.max(3, user.length - 2))}@${domain}`;
}

export function getAdminEmail(): string {
  return (
    process.env.ADMIN_2FA_EMAIL ||
    process.env.RESEND_TO_EMAIL ||
    "deyarnob087@gmail.com"
  ).trim();
}

/**
 * Resolve WebAuthn rpID & expectedOrigin cleanly for both localhost and production domains.
 */
export function resolveWebAuthnContext(request: NextRequest): {
  rpID: string;
  origin: string;
  rpName: string;
} {
  const reqOrigin = request.headers.get("origin");
  const hostHeader =
    request.headers.get("x-forwarded-host") ||
    request.headers.get("host") ||
    "localhost:3000";
  const protoHeader =
    request.headers.get("x-forwarded-proto") ||
    (hostHeader.startsWith("localhost") || hostHeader.startsWith("127.0.0.1")
      ? "http"
      : "https");

  let origin = `${protoHeader}://${hostHeader}`;
  if (reqOrigin) {
    try {
      const u = new URL(reqOrigin);
      origin = u.origin;
    } catch {
      // keep constructed origin
    }
  }

  let hostname = "localhost";
  try {
    hostname = new URL(origin).hostname.toLowerCase();
  } catch {
    hostname = hostHeader.split(":")[0].toLowerCase();
  }

  // Use bare apex domain if on arnobdey.me or www.arnobdey.me so passkeys work on both!
  const rpID =
    hostname === "arnobdey.me" || hostname.endsWith(".arnobdey.me")
      ? "arnobdey.me"
      : hostname;

  return {
    rpID,
    origin,
    rpName: "Arnob Dey Private Studio",
  };
}

export async function logSecurityEvent(
  request: NextRequest,
  event: {
    status: AdminSecurityEvent["status"];
    method: string;
    note?: string;
  }
): Promise<void> {
  try {
    const ip = getClientIp(request);
    const ua = request.headers.get("user-agent") || "";
    const { device, browser, os } = parseUserAgent(ua);
    const countryCode = (
      request.headers.get("x-vercel-ip-country") ||
      request.headers.get("cf-ipcountry") ||
      ""
    ).toUpperCase();
    const cityRaw = request.headers.get("x-vercel-ip-city") || "";
    const city = cityRaw ? decodeURIComponent(cityRaw) : "";
    const country = countryCode ? resolveCountryName(countryCode) : "Local / Direct";
    const location = city ? `${city}, ${country}` : country;

    const entry: AdminSecurityEvent = {
      timestamp: new Date(),
      status: event.status,
      method: event.method,
      ip,
      location,
      device,
      browser,
      os,
      ...(event.note ? { note: event.note } : {}),
    };

    const db = await getDb();
    const col = db.collection<AdminSecurityDoc>(SECURITY_COLLECTION);
    await col.updateOne(
      { doc_id: SECURITY_DOC_ID },
      {
        $push: {
          loginHistory: {
            $each: [entry],
            $position: 0,
            $slice: 30,
          },
        },
        $set: { doc_id: SECURITY_DOC_ID, updatedAt: new Date() },
      },
      { upsert: true }
    );
  } catch (err) {
    console.warn("Security audit log skipped:", (err as Error)?.message || err);
  }
}

/**
 * Send a 6-digit 2FA verification code via Resend to Arnob's private email.
 */
export async function sendAdminOtpEmail(
  code: string,
  request: NextRequest
): Promise<{ ok: boolean; error?: string }> {
  const apiKey = process.env.RESEND_API_KEY;
  const fromEmail = process.env.RESEND_FROM_EMAIL || "onboarding@resend.dev";
  const toEmail = getAdminEmail();

  if (!apiKey || !toEmail) {
    return { ok: false, error: "Email 2FA service is not configured." };
  }

  const ip = getClientIp(request);
  const { device, browser, os } = parseUserAgent(
    request.headers.get("user-agent") || ""
  );
  const cityRaw = request.headers.get("x-vercel-ip-city") || "";
  const countryCode = (
    request.headers.get("x-vercel-ip-country") || ""
  ).toUpperCase();
  const location = cityRaw
    ? `${decodeURIComponent(cityRaw)}, ${resolveCountryName(countryCode)}`
    : countryCode
    ? resolveCountryName(countryCode)
    : "Local / Unknown";

  const timeDhaka = new Date().toLocaleString("en-GB", {
    timeZone: "Asia/Dhaka",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        from: `Portfolio Security <${fromEmail}>`,
        to: [toEmail],
        subject: `${code} — Your Private Admin 2FA Verification Code`,
        html: `
          <div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:16px;">
            <h2 style="margin:0 0 8px;color:#0f172a;">🔐 Two-Step Verification Code</h2>
            <p style="margin:0 0 20px;color:#475569;font-size:14px;">
              A login attempt passed Step 1 (Password) on your Private Admin Workspace. Enter this 6-digit code within <strong>5 minutes</strong>:
            </p>
            <div style="background:#0f172a;color:#38bdf8;font-family:monospace;font-size:34px;font-weight:800;letter-spacing:10px;text-align:center;padding:18px 24px;border-radius:12px;">
              ${code}
            </div>
            <div style="margin-top:20px;padding:14px;background:#f8fafc;border-radius:10px;font-size:12px;color:#475569;line-height:1.7;">
              <strong>Device:</strong> ${device} · ${browser} (${os})<br/>
              <strong>Location:</strong> ${location}<br/>
              <strong>IP:</strong> ${ip}<br/>
              <strong>Time (Dhaka):</strong> ${timeDhaka}
            </div>
            <p style="margin:16px 0 0;font-size:12px;color:#94a3b8;">
              If this wasn't you, ignore this email — nobody can enter without this code or your registered fingerprint/passkey.
            </p>
          </div>
        `,
      }),
    });

    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      console.error("Resend 2FA email error:", res.status, body);
      return { ok: false, error: "Could not deliver 2FA verification email." };
    }

    return { ok: true };
  } catch (err) {
    console.error("2FA email send failed:", err);
    return { ok: false, error: "Failed to contact email provider." };
  }
}

export function generateEightDigitRecoveryCode(): string {
  const part1 = String(crypto.randomInt(1000, 10000));
  const part2 = String(crypto.randomInt(1000, 10000));
  return `${part1}-${part2}`;
}

export function hashRecoverySecret(value: string, salt = "recovery"): string {
  const secret =
    process.env.ADMIN_JWT_SECRET || process.env.ADMIN_PASSWORD || "recovery-salt";
  return crypto
    .createHmac("sha256", secret)
    .update(`${salt}:${value.trim().toLowerCase()}`)
    .digest("hex");
}

function getRequestContextMeta(request: NextRequest) {
  const ip = getClientIp(request);
  const { device, browser, os } = parseUserAgent(
    request.headers.get("user-agent") || ""
  );
  const cityRaw = request.headers.get("x-vercel-ip-city") || "";
  const countryCode = (
    request.headers.get("x-vercel-ip-country") || ""
  ).toUpperCase();
  const location = cityRaw
    ? `${decodeURIComponent(cityRaw)}, ${resolveCountryName(countryCode)}`
    : countryCode
    ? resolveCountryName(countryCode)
    : "Local / Unknown";
  const timeDhaka = new Date().toLocaleString("en-GB", {
    timeZone: "Asia/Dhaka",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
  return { ip, device, browser, os, location, timeDhaka };
}

/**
 * Send high-alert Gmail Account Recovery email with 8-digit code + 1-click Cancel link.
 */
export async function sendAdminRecoveryEmail(
  code: string,
  cancelToken: string,
  request: NextRequest
): Promise<{ ok: boolean; error?: string }> {
  const apiKey = process.env.RESEND_API_KEY;
  const fromEmail = process.env.RESEND_FROM_EMAIL || "onboarding@resend.dev";
  const toEmail = getAdminEmail();

  if (!apiKey || !toEmail) {
    return { ok: false, error: "Recovery email service is not configured." };
  }

  const { origin } = resolveWebAuthnContext(request);
  const cancelUrl = `${origin}/api/auth/admin/recovery/cancel?token=${encodeURIComponent(cancelToken)}`;
  const meta = getRequestContextMeta(request);

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        from: `Portfolio Security Alert <${fromEmail}>`,
        to: [toEmail],
        subject: `🚨 Account Recovery Requested (${code}) — Private Admin Vault`,
        html: `
          <div style="font-family:Arial,sans-serif;max-width:540px;margin:0 auto;padding:24px;border:2px solid #fecdd3;border-radius:16px;background:#ffffff;">
            <h2 style="margin:0 0 8px;color:#be123c;">🚨 Emergency Account Recovery Request</h2>
            <p style="margin:0 0 18px;color:#334155;font-size:14px;line-height:1.6;">
              Someone passed your <strong>Admin Password</strong> on an untrusted device (without a registered Fingerprint / Passkey) and requested <strong>Account Recovery</strong>.
            </p>
            <p style="margin:0 0 8px;color:#0f172a;font-size:13px;font-weight:bold;">
              If this is YOU, enter this 8-digit Recovery Code within 10 minutes:
            </p>
            <div style="background:#0f172a;color:#38bdf8;font-family:monospace;font-size:30px;font-weight:800;letter-spacing:6px;text-align:center;padding:18px 20px;border-radius:12px;">
              ${code}
            </div>
            <div style="margin-top:18px;padding:14px;background:#f8fafc;border-radius:10px;font-size:12px;color:#475569;line-height:1.7;">
              <strong>Device:</strong> ${meta.device} · ${meta.browser} (${meta.os})<br/>
              <strong>Location:</strong> ${meta.location}<br/>
              <strong>IP Address:</strong> ${meta.ip}<br/>
              <strong>Time (Dhaka):</strong> ${meta.timeDhaka}
            </div>
            <div style="margin-top:20px;text-align:center;">
              <a href="${cancelUrl}" style="display:inline-block;background:#e11d48;color:#ffffff;text-decoration:none;font-weight:bold;font-size:13px;padding:12px 22px;border-radius:10px;">
                ❌ This Wasn't Me — Cancel Recovery Immediately
              </a>
            </div>
            <p style="margin:16px 0 0;font-size:11px;color:#94a3b8;text-align:center;">
              Your Strict Device Lock remains ON even after recovery. Change your password if you did not request this.
            </p>
          </div>
        `,
      }),
    });

    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      console.error("Resend recovery email error:", res.status, body);
      return { ok: false, error: "Could not deliver recovery email." };
    }

    return { ok: true };
  } catch (err) {
    console.error("Recovery email send failed:", err);
    return { ok: false, error: "Failed to contact email provider." };
  }
}

/**
 * Send confirmation email right after Account Recovery unlocks the Admin Vault.
 */
export async function sendRecoverySuccessAlert(
  request: NextRequest
): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  const fromEmail = process.env.RESEND_FROM_EMAIL || "onboarding@resend.dev";
  const toEmail = getAdminEmail();
  if (!apiKey || !toEmail) return;

  const meta = getRequestContextMeta(request);
  try {
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        from: `Portfolio Security Alert <${fromEmail}>`,
        to: [toEmail],
        subject: "✅ Admin Vault Unlocked via Account Recovery",
        html: `
          <div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:16px;">
            <h2 style="margin:0 0 10px;color:#0f172a;">✅ Account Recovery Completed</h2>
            <p style="margin:0 0 14px;color:#475569;font-size:14px;">
              Your Private Admin Workspace was just unlocked using Gmail Emergency Account Recovery.
            </p>
            <div style="padding:14px;background:#f8fafc;border-radius:10px;font-size:12px;color:#475569;line-height:1.7;">
              <strong>Device:</strong> ${meta.device} · ${meta.browser} (${meta.os})<br/>
              <strong>Location:</strong> ${meta.location}<br/>
              <strong>IP:</strong> ${meta.ip}<br/>
              <strong>Time (Dhaka):</strong> ${meta.timeDhaka}
            </div>
            <p style="margin:14px 0 0;font-size:12px;color:#64748b;">
              Tip: Open <strong>Security &amp; Passkeys</strong> inside Admin to revoke lost devices or register your new device.
            </p>
          </div>
        `,
      }),
    });
  } catch {
    // Non-blocking alert
  }
}

/**
 * Mark a visitorId as belonging to the portfolio owner's passkey/admin device,
 * and purge any previously logged self-visits from `visitor_analytics`.
 */
export async function excludeOwnerVisitorId(
  visitorId?: string
): Promise<number> {
  const cleanId = String(visitorId || "").trim().slice(0, 60);
  if (!cleanId) return 0;

  try {
    const db = await getDb();
    const secCol = db.collection<AdminSecurityDoc>(SECURITY_COLLECTION);
    await secCol.updateOne(
      { doc_id: SECURITY_DOC_ID },
      {
        $addToSet: { ignoredVisitorIds: cleanId },
        $set: { doc_id: SECURITY_DOC_ID, updatedAt: new Date() },
      },
      { upsert: true }
    );

    const analyticsColName =
      process.env.MONGODB_ANALYTICS_COLLECTION || "visitor_analytics";
    const delRes = await db
      .collection(analyticsColName)
      .deleteMany({ visitorId: cleanId });
    return delRes.deletedCount || 0;
  } catch (err) {
    console.warn("Owner visitor exclusion skipped:", (err as Error)?.message || err);
    return 0;
  }
}
