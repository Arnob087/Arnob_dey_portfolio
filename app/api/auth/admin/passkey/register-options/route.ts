import { NextRequest, NextResponse } from "next/server";
import { generateRegistrationOptions } from "@simplewebauthn/server";
import type { AuthenticatorTransport } from "@simplewebauthn/server";
import { requireAdmin } from "@/lib/auth";
import {
  getSecurityDoc,
  updateSecurityDoc,
  resolveWebAuthnContext,
  getAdminEmail,
} from "@/lib/admin-security";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const authError = await requireAdmin(request);
  if (authError) return authError;

  try {
    const { rpID, rpName } = resolveWebAuthnContext(request);
    const securityDoc = await getSecurityDoc();
    const domainPasskeys = securityDoc.passkeys.filter((p) => p.rpID === rpID);

    const options = await generateRegistrationOptions({
      rpName,
      rpID,
      userName: getAdminEmail(),
      userDisplayName: "Arnob Dey (Admin)",
      attestationType: "none",
      excludeCredentials: domainPasskeys.map((pk) => ({
        id: pk.id,
        transports: pk.transports as AuthenticatorTransport[],
      })),
      authenticatorSelection: {
        residentKey: "preferred",
        userVerification: "required",
      },
    });

    await updateSecurityDoc({
      $set: {
        pendingWebAuthn: {
          challenge: options.challenge,
          type: "register",
          rpID,
          expiresAt: new Date(Date.now() + 5 * 60 * 1000),
        },
      },
    });

    return NextResponse.json({ success: true, options, rpID });
  } catch (err) {
    console.error("Passkey register-options error:", err);
    return NextResponse.json(
      { success: false, error: "Failed to initialize passkey registration." },
      { status: 500 }
    );
  }
}
