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
    | "lock_changed";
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
  pendingOtp: PendingOtpState | null;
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
      pendingOtp: existing.pendingOtp || null,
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
    pendingOtp: null,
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
