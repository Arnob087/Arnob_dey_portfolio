import { NextRequest, NextResponse } from "next/server";
import { getDb, COLLECTION_NAME, DOC_ID } from "@/lib/mongodb";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const HEARTBEAT_DOC_ID = "cron_heartbeat";

async function handleKeepAlive(request: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;

  if (cronSecret) {
    const authHeader = request.headers.get("authorization");
    const querySecret = request.nextUrl.searchParams.get("secret");
    const isAuthorized =
      authHeader === `Bearer ${cronSecret}` || querySecret === cronSecret;

    if (!isAuthorized) {
      return NextResponse.json(
        { ok: false, error: "Unauthorized" },
        { status: 401 }
      );
    }
  } else {
    // Fallback protection if CRON_SECRET is not configured yet
    const ip = getClientIp(request);
    const limit = checkRateLimit(`cron-keep-alive:${ip}`, {
      max: 6,
      windowSeconds: 300,
    });
    if (!limit.allowed) {
      return NextResponse.json(
        { ok: false, error: "Too many requests" },
        { status: 429 }
      );
    }
  }

  try {
    const db = await getDb();
    await db.command({ ping: 1 });

    const collection = db.collection(COLLECTION_NAME);
    const now = new Date();

    // Update a separate heartbeat doc (never touches main_portfolio_content)
    const heartbeat = await collection.findOneAndUpdate(
      { doc_id: HEARTBEAT_DOC_ID },
      {
        $set: {
          doc_id: HEARTBEAT_DOC_ID,
          lastPingAt: now,
          updatedAt: now,
          source: "keep-alive-cron",
        },
        $inc: { pingCount: 1 },
      },
      { upsert: true, returnDocument: "after" }
    );

    // Confirm main portfolio document exists without exposing its data
    const portfolioExists = await collection.countDocuments(
      { doc_id: DOC_ID },
      { limit: 1 }
    );

    return NextResponse.json({
      ok: true,
      status: "mongodb-active",
      hasPortfolioData: portfolioExists > 0,
      lastPingAt: now.toISOString(),
      pingCount: heartbeat?.pingCount ?? 1,
    });
  } catch (error) {
    console.error("Keep-alive cron error:", error);
    return NextResponse.json(
      { ok: false, error: "MongoDB ping failed" },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  return handleKeepAlive(request);
}

export async function POST(request: NextRequest) {
  return handleKeepAlive(request);
}
