import { NextRequest, NextResponse } from "next/server";
import { verifyAuthenticationResponse } from "@simplewebauthn/server";
import type {
  AuthenticationResponseJSON,
  AuthenticatorTransport,
} from "@simplewebauthn/server";
import {
  createToken,
  setSessionCookie,
  setOwnerDeviceCookie,
  clearPending2FACookie,
  verifyPending2FAToken,
} from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { invalidateIgnoredVisitorCache } from "@/lib/analytics";
import {
  getSecurityDoc,
  updateSecurityDoc,
  resolveWebAuthnContext,
  logSecurityEvent,
  excludeOwnerVisitorId,
} from "@/lib/admin-security";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const limit = checkRateLimit(`passkey-verify:${ip}`, {
    max: 15,
    windowSeconds: 900,
  });
  if (!limit.allowed) {
    return NextResponse.json(
      {
        success: false,
        error: `Too many verification attempts. Try again in ${limit.retryAfterSeconds}s.`,
      },
      { status: 429 }
    );
  }

  try {
    const body = await request.json();
    const assertion = body?.response as AuthenticationResponseJSON | undefined;
    if (!assertion?.id) {
      return NextResponse.json(
        { success: false, error: "Invalid passkey response." },
        { status: 400 }
      );
    }

    const { rpID, origin } = resolveWebAuthnContext(request);
    const securityDoc = await getSecurityDoc();
    const pending = securityDoc.pendingWebAuthn;

    if (
      !pending ||
      pending.type !== "authenticate" ||
      pending.rpID !== rpID ||
      new Date(pending.expiresAt).getTime() < Date.now()
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "Passkey challenge expired. Please try again.",
        },
        { status: 401 }
      );
    }

    const matchedPasskey = securityDoc.passkeys.find(
      (p) => p.id === assertion.id && p.rpID === rpID
    );
    if (!matchedPasskey) {
      await logSecurityEvent(request, {
        status: "blocked_device",
        method: "Passkey",
        note: "Unrecognized credential attempted login",
      });
      return NextResponse.json(
        {
          success: false,
          error: "This device's passkey is not authorized.",
        },
        { status: 401 }
      );
    }

    const verification = await verifyAuthenticationResponse({
      response: assertion,
      expectedChallenge: pending.challenge,
      expectedOrigin: origin,
      expectedRPID: rpID,
      requireUserVerification: true,
      credential: {
        id: matchedPasskey.id,
        publicKey: new Uint8Array(
          Buffer.from(matchedPasskey.publicKey, "base64")
        ),
        counter: matchedPasskey.counter,
        transports: matchedPasskey.transports as AuthenticatorTransport[],
      },
    });

    if (!verification.verified) {
      await logSecurityEvent(request, {
        status: "failed_passkey",
        method: "Passkey",
        note: "Cryptographic signature verification failed",
      });
      return NextResponse.json(
        { success: false, error: "Fingerprint / Passkey verification failed." },
        { status: 401 }
      );
    }

    // Update counter & lastUsedAt to block replay attacks
    const updatedPasskeys = securityDoc.passkeys.map((pk) =>
      pk.id === matchedPasskey.id
        ? {
            ...pk,
            counter: verification.authenticationInfo.newCounter,
            lastUsedAt: new Date(),
          }
        : pk
    );

    const hadPasswordStep1 = Boolean(await verifyPending2FAToken(request));

    await updateSecurityDoc({
      $set: {
        passkeys: updatedPasskeys,
        pendingWebAuthn: null,
        pendingOtp: null,
      },
    });

    await logSecurityEvent(request, {
      status: "success",
      method: hadPasswordStep1
        ? `Password + Passkey (${matchedPasskey.deviceName})`
        : `Fingerprint / Passkey (${matchedPasskey.deviceName})`,
    });

    // Exclude this passkey device from Visitor Analytics & clean any past self-visits
    if (typeof body?.visitorId === "string" && body.visitorId.trim()) {
      await excludeOwnerVisitorId(body.visitorId);
      invalidateIgnoredVisitorCache();
    }

    const token = await createToken();
    const response = NextResponse.json({
      success: true,
      deviceName: matchedPasskey.deviceName,
    });
    clearPending2FACookie(response);
    setOwnerDeviceCookie(response);
    return setSessionCookie(response, token);
  } catch (err) {
    console.error("Passkey auth-verify error:", err);
    await logSecurityEvent(request, {
      status: "failed_passkey",
      method: "Passkey",
      note: (err as Error)?.message?.slice(0, 100) || "Verification error",
    });
    return NextResponse.json(
      {
        success: false,
        error: "Fingerprint / Passkey could not be verified on this device.",
      },
      { status: 401 }
    );
  }
}
