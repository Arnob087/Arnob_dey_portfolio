import { NextRequest, NextResponse } from "next/server";
import { generateAuthenticationOptions } from "@simplewebauthn/server";
import type { AuthenticatorTransport } from "@simplewebauthn/server";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import {
  getSecurityDoc,
  updateSecurityDoc,
  resolveWebAuthnContext,
} from "@/lib/admin-security";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const limit = checkRateLimit(`passkey-auth:${ip}`, {
    max: 15,
    windowSeconds: 900,
  });
  if (!limit.allowed) {
    return NextResponse.json(
      {
        success: false,
        error: `Too many passkey attempts. Try again in ${limit.retryAfterSeconds}s.`,
      },
      { status: 429 }
    );
  }

  try {
    const { rpID } = resolveWebAuthnContext(request);
    const securityDoc = await getSecurityDoc();
    const domainPasskeys = securityDoc.passkeys.filter((p) => p.rpID === rpID);

    if (domainPasskeys.length === 0) {
      return NextResponse.json(
        {
          success: false,
          error:
            "No Fingerprint / Passkey is registered on this domain yet. Sign in with Password + Email 2FA first to register this device.",
        },
        { status: 400 }
      );
    }

    const options = await generateAuthenticationOptions({
      rpID,
      userVerification: "required",
      allowCredentials: domainPasskeys.map((pk) => ({
        id: pk.id,
        transports: pk.transports as AuthenticatorTransport[],
      })),
    });

    await updateSecurityDoc({
      $set: {
        pendingWebAuthn: {
          challenge: options.challenge,
          type: "authenticate",
          rpID,
          expiresAt: new Date(Date.now() + 5 * 60 * 1000),
        },
      },
    });

    return NextResponse.json({ success: true, options });
  } catch (err) {
    console.error("Passkey auth-options error:", err);
    return NextResponse.json(
      { success: false, error: "Failed to start Fingerprint / Passkey check." },
      { status: 500 }
    );
  }
}
