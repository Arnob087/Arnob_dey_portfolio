import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import {
  getSecurityDoc,
  updateSecurityDoc,
  resolveWebAuthnContext,
  maskEmail,
  getAdminEmail,
  logSecurityEvent,
} from "@/lib/admin-security";

export const dynamic = "force-dynamic";

// GET — return security posture, registered passkeys, and recent admin login history
export async function GET(request: NextRequest) {
  const authError = await requireAdmin(request);
  if (authError) return authError;

  try {
    const { rpID } = resolveWebAuthnContext(request);
    const doc = await getSecurityDoc();

    return NextResponse.json({
      success: true,
      currentRpID: rpID,
      maskedEmail: maskEmail(getAdminEmail()),
      strictPasskeyLock: doc.strictPasskeyLock,
      passkeys: doc.passkeys.map((pk) => ({
        id: pk.id,
        deviceName: pk.deviceName,
        deviceType: pk.deviceType,
        backedUp: pk.backedUp,
        rpID: pk.rpID,
        matchesCurrentDomain: pk.rpID === rpID,
        createdAt: new Date(pk.createdAt).toISOString(),
        lastUsedAt: pk.lastUsedAt
          ? new Date(pk.lastUsedAt).toISOString()
          : null,
      })),
      loginHistory: doc.loginHistory.slice(0, 25).map((ev) => ({
        ...ev,
        timestamp: new Date(ev.timestamp).toISOString(),
      })),
    });
  } catch (err) {
    console.error("GET /api/auth/admin/security error:", err);
    return NextResponse.json(
      { success: false, error: "Failed to load security settings." },
      { status: 500 }
    );
  }
}

// PATCH — toggle Strict Device Lock (Block Other Devices)
export async function PATCH(request: NextRequest) {
  const authError = await requireAdmin(request);
  if (authError) return authError;

  try {
    const body = await request.json();
    const wantLock = Boolean(body?.strictPasskeyLock);
    const { rpID } = resolveWebAuthnContext(request);
    const doc = await getSecurityDoc();

    const domainPasskeys = doc.passkeys.filter((p) => p.rpID === rpID);
    if (wantLock && domainPasskeys.length === 0) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Register at least one Fingerprint / Passkey on this domain before enabling Strict Device Lock.",
        },
        { status: 400 }
      );
    }

    await updateSecurityDoc({ $set: { strictPasskeyLock: wantLock } });
    await logSecurityEvent(request, {
      status: "lock_changed",
      method: "Security Settings",
      note: wantLock
        ? "Enabled Strict Passkey-Only Device Lock"
        : "Disabled Strict Device Lock (Email 2FA fallback allowed)",
    });

    return NextResponse.json({ success: true, strictPasskeyLock: wantLock });
  } catch (err) {
    console.error("PATCH /api/auth/admin/security error:", err);
    return NextResponse.json(
      { success: false, error: "Failed to update security setting." },
      { status: 500 }
    );
  }
}

// DELETE — revoke/delete a registered passkey by ?id=...
export async function DELETE(request: NextRequest) {
  const authError = await requireAdmin(request);
  if (authError) return authError;

  try {
    const { searchParams } = new URL(request.url);
    const id = (searchParams.get("id") || "").trim();
    if (!id) {
      return NextResponse.json(
        { success: false, error: "Passkey ID is required." },
        { status: 400 }
      );
    }

    const { rpID } = resolveWebAuthnContext(request);
    const doc = await getSecurityDoc();
    const target = doc.passkeys.find((p) => p.id === id);
    const remaining = doc.passkeys.filter((p) => p.id !== id);
    const remainingForDomain = remaining.filter((p) => p.rpID === rpID);

    // Prevent lockout: automatically disable Strict Device Lock if no passkeys remain on this domain
    const strictPasskeyLock =
      remainingForDomain.length === 0 ? false : doc.strictPasskeyLock;

    await updateSecurityDoc({
      $set: {
        passkeys: remaining,
        strictPasskeyLock,
      },
    });

    await logSecurityEvent(request, {
      status: "passkey_removed",
      method: "Security Settings",
      note: `Revoked "${target?.deviceName || id}"`,
    });

    return NextResponse.json({
      success: true,
      strictPasskeyLock,
    });
  } catch (err) {
    console.error("DELETE /api/auth/admin/security error:", err);
    return NextResponse.json(
      { success: false, error: "Failed to remove passkey." },
      { status: 500 }
    );
  }
}
