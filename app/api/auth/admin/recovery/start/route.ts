import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { verifyPending2FAToken } from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import {
  getAdminEmail,
  maskEmail,
  updateSecurityDoc,
  generateEightDigitRecoveryCode,
  hashRecoverySecret,
  sendAdminRecoveryEmail,
  logSecurityEvent,
} from "@/lib/admin-security";

export const dynamic = "force-dynamic";

/**
 * POST /api/auth/admin/recovery/start
 * Google-style Emergency Account Recovery while Strict Device Lock stays ON:
 * 1. Requires valid Step-1 password session (`admin_2fa_pending` cookie)
 * 2. Requires the user to type their EXACT full admin Gmail address (never revealed in UI!)
 * 3. Sends an 8-digit Recovery Code + 1-click Cancel link to that Gmail address
 */
export async function POST(request: NextRequest) {
  const ip = getClientIp(request);

  // Very strict rate limit: max 3 recovery requests per 30 minutes per IP
  const limit = checkRateLimit(`recovery-start:${ip}`, {
    max: 3,
    windowSeconds: 1800,
  });
  if (!limit.allowed) {
    return NextResponse.json(
      {
        success: false,
        error: `Too many recovery requests. Try again in ${Math.ceil(
          limit.retryAfterSeconds / 60
        )} min.`,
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
          error: "Step 1 password session expired. Please re-enter your password first.",
        },
        { status: 401 }
      );
    }

    const body = await request.json();
    const typedEmail = String(body?.email || "").trim().toLowerCase();
    const realEmail = getAdminEmail().trim().toLowerCase();

    // Constant-time email confirmation check
    const a = Buffer.from(typedEmail, "utf8");
    const b = Buffer.from(realEmail, "utf8");
    const emailMatches = a.length === b.length && crypto.timingSafeEqual(a, b);

    if (!emailMatches) {
      await logSecurityEvent(request, {
        status: "blocked_device",
        method: "Account Recovery",
        note: "Typed recovery Gmail did not match owner email",
      });
      return NextResponse.json(
        {
          success: false,
          error: "That email does not match your registered recovery Gmail address.",
        },
        { status: 403 }
      );
    }

    const recoveryCode = generateEightDigitRecoveryCode();
    const cleanDigits = recoveryCode.replace(/\D/g, "");
    const cancelToken = crypto.randomBytes(24).toString("hex");

    const emailRes = await sendAdminRecoveryEmail(
      recoveryCode,
      cancelToken,
      request
    );
    if (!emailRes.ok) {
      return NextResponse.json(
        {
          success: false,
          error: emailRes.error || "Could not send recovery email.",
        },
        { status: 500 }
      );
    }

    await updateSecurityDoc({
      $set: {
        pendingRecovery: {
          challengeId,
          codeHash: hashRecoverySecret(cleanDigits, `rec:${challengeId}`),
          cancelTokenHash: hashRecoverySecret(cancelToken, "cancel"),
          expiresAt: new Date(Date.now() + 10 * 60 * 1000), // 10 min
          attempts: 0,
          createdAt: new Date(),
        },
      },
    });

    await logSecurityEvent(request, {
      status: "recovery_started",
      method: "Gmail Emergency Recovery",
      note: `Recovery code dispatched to ${maskEmail(realEmail)}`,
    });

    return NextResponse.json({
      success: true,
      maskedEmail: maskEmail(realEmail),
      message: `8-digit recovery code sent to ${maskEmail(realEmail)} (valid for 10 minutes).`,
    });
  } catch (err) {
    console.error("Recovery start error:", err);
    return NextResponse.json(
      { success: false, error: "Could not initiate account recovery." },
      { status: 500 }
    );
  }
}
