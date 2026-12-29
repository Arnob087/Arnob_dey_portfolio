import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import {
  recordAnalyticsEvent,
  VALID_EVENT_TYPES,
  AnalyticsEventType,
} from "@/lib/analytics";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);

  // Generous limit for smooth browsing while blocking spam floods
  const limit = checkRateLimit(`analytics-track:${ip}`, {
    max: 160,
    windowSeconds: 300,
  });
  if (!limit.allowed) {
    return NextResponse.json({ ok: false }, { status: 429 });
  }

  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    const rawType = String(body.eventType || "page_view") as AnalyticsEventType;
    const eventType: AnalyticsEventType = VALID_EVENT_TYPES.has(rawType)
      ? rawType
      : "click";

    const cookieVid = request.cookies.get("ad_vid")?.value || "";
    const bodyVid =
      typeof body.visitorId === "string" ? body.visitorId.trim().slice(0, 40) : "";
    const resolvedVid = cookieVid || bodyVid || undefined;

    await recordAnalyticsEvent(request, {
      visitorId: resolvedVid,
      sessionId: typeof body.sessionId === "string" ? body.sessionId : undefined,
      eventType,
      path: typeof body.path === "string" ? body.path : "/",
      target: typeof body.target === "string" ? body.target : "",
      detail: typeof body.detail === "string" ? body.detail : "",
      referrer: typeof body.referrer === "string" ? body.referrer : "",
      screen: typeof body.screen === "string" ? body.screen : "",
      timezone: typeof body.timezone === "string" ? body.timezone : "",
      language: typeof body.language === "string" ? body.language : "",
      durationSec:
        typeof body.durationSec === "number" ? body.durationSec : undefined,
    });

    const response = NextResponse.json({ ok: true });
    // Persist long-lived visitor cookie so returning visitors are ALWAYS matched as the same visitor
    if (!cookieVid && resolvedVid) {
      response.cookies.set("ad_vid", resolvedVid, {
        httpOnly: false,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 365, // 1 year
      });
    }
    return response;
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
