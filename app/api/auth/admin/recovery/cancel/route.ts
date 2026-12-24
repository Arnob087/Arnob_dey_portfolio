import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  getSecurityDoc,
  updateSecurityDoc,
  hashRecoverySecret,
  logSecurityEvent,
} from "@/lib/admin-security";

export const dynamic = "force-dynamic";

/**
 * GET /api/auth/admin/recovery/cancel?token=...
 * 1-click emergency kill switch from the alert email if an unauthorized user
 * ever triggered Account Recovery.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const token = (searchParams.get("token") || "").trim();

  if (!token) {
    return new NextResponse("Invalid cancellation link.", {
      status: 400,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }

  try {
    const doc = await getSecurityDoc();
    const pending = doc.pendingRecovery;

    if (pending?.cancelTokenHash) {
      const candidate = hashRecoverySecret(token, "cancel");
      const a = Buffer.from(candidate, "hex");
      const b = Buffer.from(pending.cancelTokenHash, "hex");
      if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
        await updateSecurityDoc({
          $set: { pendingRecovery: null, pendingOtp: null },
        });
        await logSecurityEvent(request, {
          status: "recovery_cancelled",
          method: "Email Kill Switch",
          note: "Owner cancelled unauthorized recovery request",
        });

        return new NextResponse(
          `<!doctype html><html><body style="font-family:Arial,sans-serif;max-width:480px;margin:60px auto;padding:24px;text-align:center;border:1px solid #e2e8f0;border-radius:16px;">
            <h2 style="color:#059669;">✅ Recovery Request Cancelled</h2>
            <p style="color:#475569;font-size:14px;">The active recovery code has been destroyed immediately. Nobody can use it to access your Admin Vault. We recommend changing your <code>ADMIN_PASSWORD</code> if you did not initiate this request.</p>
          </body></html>`,
          { status: 200, headers: { "Content-Type": "text/html; charset=utf-8" } }
        );
      }
    }

    return new NextResponse(
      `<!doctype html><html><body style="font-family:Arial,sans-serif;max-width:480px;margin:60px auto;padding:24px;text-align:center;border:1px solid #e2e8f0;border-radius:16px;">
        <h2 style="color:#334155;">No Active Recovery Request</h2>
        <p style="color:#64748b;font-size:14px;">This recovery request has already expired or been cancelled.</p>
      </body></html>`,
      { status: 200, headers: { "Content-Type": "text/html; charset=utf-8" } }
    );
  } catch {
    return new NextResponse("Error cancelling recovery request.", {
      status: 500,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }
}
