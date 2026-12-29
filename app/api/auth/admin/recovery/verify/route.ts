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
  hashRecoverySecret,
  logSecurityEvent,
  sendRecoverySuccessAlert,
  excludeOwnerVisitorId,
} from "@/lib/admin-security";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const limit = checkRateLimit(`recovery-verify:${ip}`, {
    max: 6,
    windowSeconds: 1800,
  });
  if (!limit.allowed) {
    return NextResponse.json(
      {
        success: false,
        error: `Too many recovery verification attempts. Try again later.`,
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
          error: "Recovery session expired. Please start from Step 1.",
        },
        { status: 401 }
      );
    }

    const body = await request.json();
    const digits = String(body?.code || "").replace(/\D/g, "");
    if (!/^\d{8}$/.test(digits)) {
      return NextResponse.json(
        { success: false, error: "Enter the 8-digit recovery code from your Gmail." },
        { status: 400 }
      );
    }

    const doc = await getSecurityDoc();
    const pending = doc.pendingRecovery;

    if (
      !pending ||
      pending.challengeId !== challengeId ||
      new Date(pending.expiresAt).getTime() < Date.now()
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "Recovery code expired or was cancelled. Please request a new one.",
        },
        { status: 401 }
      );
    }

    if (pending.attempts >= 3) {
      await updateSecurityDoc({ $set: { pendingRecovery: null } });
      return NextResponse.json(
        {
          success: false,
          error: "Too many wrong recovery codes. Request cancelled for safety.",
        },
        { status: 401 }
      );
    }

    const candidateHash = hashRecoverySecret(digits, `rec:${challengeId}`);
    const a = Buffer.from(candidateHash, "hex");
    const b = Buffer.from(pending.codeHash, "hex");
    const matches = a.length === b.length && crypto.timingSafeEqual(a, b);

    if (!matches) {
      await updateSecurityDoc({
        $set: { "pendingRecovery.attempts": pending.attempts + 1 },
      });
      await logSecurityEvent(request, {
        status: "failed_otp",
        method: "Gmail Account Recovery",
        note: `Wrong 8-digit recovery code (${pending.attempts + 1}/3)`,
      });
      return NextResponse.json(
        {
          success: false,
          error: `Incorrect recovery code (${2 - pending.attempts} attempts left).`,
        },
        { status: 401 }
      );
    }

    // Recovery verified! Strict Device Lock stays ON so security is never silently weakened.
    await updateSecurityDoc({
      $set: { pendingRecovery: null, pendingOtp: null },
    });
    await logSecurityEvent(request, {
      status: "recovery_success",
      method: "Gmail Emergency Recovery",
      note: "Unlocked without passkey — Strict Device Lock remains ON",
    });
    await sendRecoverySuccessAlert(request);

    if (typeof body?.visitorId === "string" && body.visitorId.trim()) {
      await excludeOwnerVisitorId(body.visitorId);
      invalidateIgnoredVisitorCache();
    }

    const token = await createToken();
    const response = NextResponse.json({
      success: true,
      recovered: true,
    });
    clearPending2FACookie(response);
    setOwnerDeviceCookie(response);
    return setSessionCookie(response, token);
  } catch (err) {
    console.error("Recovery verify error:", err);
    return NextResponse.json(
      { success: false, error: "Could not verify recovery code." },
      { status: 500 }
    );
  }
}
