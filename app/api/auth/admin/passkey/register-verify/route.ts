import { NextRequest, NextResponse } from "next/server";
import { verifyRegistrationResponse } from "@simplewebauthn/server";
import type { RegistrationResponseJSON } from "@simplewebauthn/server";
import { requireAdmin, setOwnerDeviceCookie } from "@/lib/auth";
import { sanitizeString } from "@/lib/sanitize";
import { parseUserAgent, invalidateIgnoredVisitorCache } from "@/lib/analytics";
import {
  getSecurityDoc,
  updateSecurityDoc,
  resolveWebAuthnContext,
  logSecurityEvent,
  excludeOwnerVisitorId,
  StoredPasskey,
} from "@/lib/admin-security";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const authError = await requireAdmin(request);
  if (authError) return authError;

  try {
    const body = await request.json();
    const registration = body?.response as RegistrationResponseJSON | undefined;
    const rawName = sanitizeString(body?.deviceName || "", 60);

    if (!registration?.id) {
      return NextResponse.json(
        { success: false, error: "Invalid passkey registration payload." },
        { status: 400 }
      );
    }

    const { rpID, origin } = resolveWebAuthnContext(request);
    const securityDoc = await getSecurityDoc();
    const pending = securityDoc.pendingWebAuthn;

    if (
      !pending ||
      pending.type !== "register" ||
      pending.rpID !== rpID ||
      new Date(pending.expiresAt).getTime() < Date.now()
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "Registration challenge expired. Please try again.",
        },
        { status: 400 }
      );
    }

    const verification = await verifyRegistrationResponse({
      response: registration,
      expectedChallenge: pending.challenge,
      expectedOrigin: origin,
      expectedRPID: rpID,
      requireUserVerification: true,
    });

    if (!verification.verified || !verification.registrationInfo) {
      return NextResponse.json(
        { success: false, error: "Passkey verification failed." },
        { status: 400 }
      );
    }

    const { credential, credentialDeviceType, credentialBackedUp } =
      verification.registrationInfo;

    const ua = request.headers.get("user-agent") || "";
    const { device, browser, os } = parseUserAgent(ua);
    const defaultLabel = `${os} ${device} (${browser})`;

    const newPasskey: StoredPasskey = {
      id: credential.id,
      publicKey: Buffer.from(credential.publicKey).toString("base64"),
      counter: credential.counter,
      transports: credential.transports || [],
      deviceName: rawName || defaultLabel,
      deviceType: credentialDeviceType,
      backedUp: credentialBackedUp,
      rpID,
      createdAt: new Date(),
    };

    const existingForDomain = securityDoc.passkeys.filter(
      (p) => p.rpID === rpID
    );
    const updatedPasskeys = [
      ...securityDoc.passkeys.filter((p) => p.id !== newPasskey.id),
      newPasskey,
    ];

    // Auto-enable Strict Device Lock when registering the very first passkey on this domain
    const strictPasskeyLock =
      existingForDomain.length === 0 ? true : securityDoc.strictPasskeyLock;

    await updateSecurityDoc({
      $set: {
        passkeys: updatedPasskeys,
        strictPasskeyLock,
        pendingWebAuthn: null,
      },
    });

    await logSecurityEvent(request, {
      status: "passkey_added",
      method: "WebAuthn Passkey",
      note: `Registered "${newPasskey.deviceName}" (${rpID})`,
    });

    // Mark this passkey device as Owner Device & purge its past self-visits from Visitor Analytics
    if (typeof body?.visitorId === "string" && body.visitorId.trim()) {
      await excludeOwnerVisitorId(body.visitorId);
      invalidateIgnoredVisitorCache();
    }

    const res = NextResponse.json({
      success: true,
      passkey: {
        id: newPasskey.id,
        deviceName: newPasskey.deviceName,
        rpID: newPasskey.rpID,
        createdAt: newPasskey.createdAt.toISOString(),
      },
      strictPasskeyLock,
    });
    return setOwnerDeviceCookie(res);
  } catch (err) {
    console.error("Passkey register-verify error:", err);
    return NextResponse.json(
      {
        success: false,
        error:
          (err as Error)?.message || "Could not verify passkey registration.",
      },
      { status: 400 }
    );
  }
}
