import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/**
 * Lightweight health check endpoint used by GitHub Actions CI/CD
 * after deploying to VPS to verify the new standalone server is live
 * (triggers automatic rollback if this fails).
 */
export async function GET() {
  return NextResponse.json({
    ok: true,
    status: "healthy",
    uptimeSec: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
}
