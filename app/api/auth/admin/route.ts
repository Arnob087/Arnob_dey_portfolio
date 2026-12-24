import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  verifyToken,
  createPending2FAToken,
  setPending2FACookie,
  clearPending2FACookie,
  clearSessionCookie,
} from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import {
  getSecurityDoc,
  updateSecurityDoc,
  verifyAdminPassword,
  generateSixDigitOtp,
  hashOtp,
  maskEmail,
  getAdminEmail,
  resolveWebAuthnContext,
  sendAdminOtpEmail,
  logSecurityEvent,
} from "@/lib/admin-security";

export const dynamic = "force-dynamic";

// GET — check admin session + available Step-2 / Passkey methods for this domain
export async function GET(request: NextRequest) {
  const authenticated = await verifyToken(request);
  const { rpID } = resolveWebAuthnContext(request);
  let passkeyAvailable = false;
  let strictPasskeyLock = false;

  try {
    const doc = await getSecurityDoc();
    passkeyAvailable = doc.passkeys.some((p) => p.rpID === rpID);
    strictPasskeyLock = doc.strictPasskeyLock && passkeyAvailable;
  } catch {
    // Non-fatal fallback
  }

  return NextResponse.json({
    authenticated,
    passkeyAvailable,
    strictPasskeyLock,
    maskedEmail: maskEmail(getAdminEmail()),
  });
}

// POST — Step 1: Verify Admin Password -> triggers Step 2 (Fingerprint/Passkey or 6-Digit Email OTP)
export async function POST(request: NextRequest) {
  const ip = getClientIp(request);

  // Strict rate limit: max 5 password attempts per 15 minutes per IP
  const limit = checkRateLimit(`login:${ip}`, { max: 5, windowSeconds: 900 });
  if (!limit.allowed) {
    return NextResponse.json(
      {
        success: false,
        error: `Too many login attempts. Try again in ${limit.retryAfterSeconds}s.`,
      },
      { status: 429 }
    );
  }

  try {
    const body = await request.json();
    const password = String(body?.password || "");
    const adminPassword = process.env.ADMIN_PASSWORD;

    if (!adminPassword) {
      return NextResponse.json(
        { success: false, error: "Admin access is not configured." },
        { status: 500 }
      );
    }

    if (!verifyAdminPassword(password, adminPassword)) {
      await logSecurityEvent(request, {
        status: "failed_password",
        method: "Password",
        note: "Incorrect admin password submitted",
      });
      return NextResponse.json(
        { success: false, error: "Incorrect password." },
        { status: 401 }
      );
    }

    const { rpID } = resolveWebAuthnContext(request);
    const securityDoc = await getSecurityDoc();
    const hasPasskeysForDomain = securityDoc.passkeys.some(
      (p) => p.rpID === rpID
    );
    const strictLockActive =
      securityDoc.strictPasskeyLock && hasPasskeysForDomain;

    const challengeId = crypto.randomBytes(16).toString("hex");
    const pendingToken = await createPending2FAToken(challengeId);

    // STRICT DEVICE LOCK: If passkeys exist & strict lock is enabled,
    // ONLY a registered device's Fingerprint / Passkey can complete Step 2!
    if (strictLockActive) {
      await updateSecurityDoc({
        $set: { pendingOtp: null },
      });

      const response = NextResponse.json({
        success: true,
        requiresStep2: true,
        methods: ["passkey"],
        strictPasskeyLock: true,
        message:
          "Password verified. Complete Step 2 using your registered Fingerprint / Passkey on this device.",
      });
      return setPending2FACookie(response, pendingToken);
    }

    // Standard 2-Step Verification: Generate & email a 6-digit OTP (plus Passkey option if registered)
    const otpCode = generateSixDigitOtp();
    const codeHash = hashOtp(otpCode, challengeId);
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

    const emailResult = await sendAdminOtpEmail(otpCode, request);
    if (!emailResult.ok) {
      return NextResponse.json(
        {
          success: false,
          error:
            emailResult.error ||
            "Could not send 2FA verification code to your email.",
        },
        { status: 500 }
      );
    }

    await updateSecurityDoc({
      $set: {
        pendingOtp: {
          challengeId,
          codeHash,
          expiresAt,
          attempts: 0,
          createdAt: new Date(),
        },
      },
    });

    const response = NextResponse.json({
      success: true,
      requiresStep2: true,
      methods: hasPasskeysForDomain ? ["passkey", "email_otp"] : ["email_otp"],
      strictPasskeyLock: false,
      maskedEmail: maskEmail(getAdminEmail()),
      message: `6-digit verification code sent to ${maskEmail(getAdminEmail())}.`,
    });
    return setPending2FACookie(response, pendingToken);
  } catch (err) {
    console.error("Admin login Step 1 error:", err);
    return NextResponse.json(
      { success: false, error: "Authentication failed." },
      { status: 500 }
    );
  }
}

// DELETE — logout (clears both session and any pending 2FA cookie)
export async function DELETE() {
  const response = NextResponse.json({ success: true });
  clearPending2FACookie(response);
  return clearSessionCookie(response);
}
