import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  verifyPending2FAToken,
  createPending2FAToken,
  setPending2FACookie,
} from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import {
  getAdminEmail,
  maskEmail,
  updateSecurityDoc,
  verifyAdminPassword,
  generateEightDigitRecoveryCode,
  hashRecoverySecret,
  sendAdminRecoveryEmail,
  logSecurityEvent,
} from "@/lib/admin-security";

export const dynamic = "force-dynamic";

/**
 * POST /api/auth/admin/recovery/start
 * Google-style Emergency Account Recovery while Strict Device Lock stays ON:
 * - Triggered ONLY after 3 failed passkey attempts on an untrusted device.
 * - Accepts Step 2 session cookie (`admin_2fa_pending`) OR `{ password, email }`
 *   when triggered after 3 failed passkey clicks on Step 1.
 * - Dispatches an 8-digit Recovery Code + 1-click Cancel link to owner's Gmail.
 */
export async function POST(request: NextRequest) {
  const ip = getClientIp(request);

  const limit = checkRateLimit(`recovery-start:${ip}`, {
    max: 5,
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
    const body = await request.json();
    const typedEmail = String(body?.email || "").trim().toLowerCase();
    const typedPassword = String(body?.password || "");

    let challengeId = await verifyPending2FAToken(request);
    let needSetPendingCookie = false;

    if (!challengeId) {
      const adminPassword = process.env.ADMIN_PASSWORD;
      if (!adminPassword) {
        return NextResponse.json(
          { success: false, error: "Admin access is not configured." },
          { status: 500 }
        );
      }
      if (!typedPassword || !verifyAdminPassword(typedPassword, adminPassword)) {
        await logSecurityEvent(request, {
          status: "failed_password",
          method: "Account Recovery",
          note: "Wrong password during emergency account recovery",
        });
        return NextResponse.json(
          { success: false, error: "Incorrect admin password." },
          { status: 401 }
        );
      }
      challengeId = crypto.randomBytes(16).toString("hex");
      needSetPendingCookie = true;
    }

    const realEmail = getAdminEmail().trim().toLowerCase();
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
          expiresAt: new Date(Date.now() + 10 * 60 * 1000),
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

    const response = NextResponse.json({
      success: true,
      maskedEmail: maskEmail(realEmail),
      message: `8-digit recovery code sent to ${maskEmail(realEmail)} (valid for 10 minutes).`,
    });

    if (needSetPendingCookie) {
      const pendingToken = await createPending2FAToken(challengeId);
      setPending2FACookie(response, pendingToken);
    }

    return response;
  } catch (err) {
    console.error("Recovery start error:", err);
    return NextResponse.json(
      { success: false, error: "Could not initiate account recovery." },
      { status: 500 }
    );
  }
}
