import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  createToken,
  setSessionCookie,
  setOwnerDeviceCookie,
  verifyPending2FAToken,
  clearPending2FACookie,
} from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { invalidateIgnoredVisitorCache } from "@/lib/analytics";
import {
  getSecurityDoc,
  updateSecurityDoc,
  hashOtp,
  resolveWebAuthnContext,
  logSecurityEvent,
  excludeOwnerVisitorId,
} from "@/lib/admin-security";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const limit = checkRateLimit(`verify-otp:${ip}`, {
    max: 10,
    windowSeconds: 900,
  });
  if (!limit.allowed) {
    return NextResponse.json(
      {
        success: false,
        error: `Too many OTP attempts. Try again in ${limit.retryAfterSeconds}s.`,
      },
      { status: 429 }
    );
  }

  try {
    const challengeId = await verifyPending2FAToken(request);
    if (!challengeId) {
      return NextResponse.json(
        {
          success: false,
          error: "Step 1 session expired. Please re-enter your password.",
        },
        { status: 401 }
      );
    }

    const body = await request.json();
    const code = String(body?.code || "").replace(/\s+/g, "");
    if (!/^\d{6}$/.test(code)) {
      return NextResponse.json(
        { success: false, error: "Enter the 6-digit numeric code." },
        { status: 400 }
      );
    }

    const securityDoc = await getSecurityDoc();
    const { rpID } = resolveWebAuthnContext(request);
    const hasPasskeysForDomain = securityDoc.passkeys.some(
      (p) => p.rpID === rpID
    );

    // Defense-in-depth: block Email OTP completely if Strict Device Lock is ON
    if (securityDoc.strictPasskeyLock && hasPasskeysForDomain) {
      await logSecurityEvent(request, {
        status: "blocked_device",
        method: "Email OTP Blocked",
        note: "Strict Passkey Lock rejected Email OTP attempt",
      });
      return NextResponse.json(
        {
          success: false,
          error:
            "Strict Device Lock is enabled. Only a registered Fingerprint / Passkey can log in.",
        },
        { status: 403 }
      );
    }

    const pending = securityDoc.pendingOtp;
    if (
      !pending ||
      pending.challengeId !== challengeId ||
      new Date(pending.expiresAt).getTime() < Date.now()
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "Verification code expired. Please sign in again.",
        },
        { status: 401 }
      );
    }

    if (pending.attempts >= 5) {
      await updateSecurityDoc({ $set: { pendingOtp: null } });
      return NextResponse.json(
        {
          success: false,
          error: "Too many wrong codes. Please start Step 1 again.",
        },
        { status: 401 }
      );
    }

    const candidateHash = hashOtp(code, challengeId);
    const a = Buffer.from(candidateHash, "hex");
    const b = Buffer.from(pending.codeHash, "hex");
    const matches = a.length === b.length && crypto.timingSafeEqual(a, b);

    if (!matches) {
      await updateSecurityDoc({
        $set: { "pendingOtp.attempts": pending.attempts + 1 },
      });
      await logSecurityEvent(request, {
        status: "failed_otp",
        method: "Email 2FA OTP",
        note: `Attempt ${pending.attempts + 1}/5 failed`,
      });
      return NextResponse.json(
        {
          success: false,
          error: `Incorrect code (${4 - pending.attempts} attempts left).`,
        },
        { status: 401 }
      );
    }

    // Success! Clear single-use OTP and issue real admin JWT session
    await updateSecurityDoc({ $set: { pendingOtp: null } });
    await logSecurityEvent(request, {
      status: "success",
      method: "Password + Email 2FA",
    });

    if (typeof body?.visitorId === "string" && body.visitorId.trim()) {
      await excludeOwnerVisitorId(body.visitorId);
      invalidateIgnoredVisitorCache();
    }

    const token = await createToken();
    const response = NextResponse.json({ success: true });
    clearPending2FACookie(response);
    setOwnerDeviceCookie(response);
    return setSessionCookie(response, token);
  } catch (err) {
    console.error("Verify OTP error:", err);
    return NextResponse.json(
      { success: false, error: "Could not verify code." },
      { status: 500 }
    );
  }
}
