import { NextRequest, NextResponse } from "next/server";
import { requireAdmin, setOwnerDeviceCookie } from "@/lib/auth";
import {
  getAnalyticsCollection,
  AnalyticsEventRecord,
  getIgnoredOwnerVisitorIds,
  invalidateIgnoredVisitorCache,
} from "@/lib/analytics";
import { excludeOwnerVisitorId } from "@/lib/admin-security";

export const dynamic = "force-dynamic";

const DHAKA_OFFSET_MS = 6 * 60 * 60 * 1000;

/**
 * Compute start-of-day in Asia/Dhaka (UTC+6) so "Today" matches Bangladesh local dates.
 */
function getDhakaDayStart(daysAgo = 0): Date {
  const nowDhaka = new Date(Date.now() + DHAKA_OFFSET_MS);
  nowDhaka.setUTCHours(0, 0, 0, 0);
  nowDhaka.setUTCDate(nowDhaka.getUTCDate() - daysAgo);
  return new Date(nowDhaka.getTime() - DHAKA_OFFSET_MS);
}

function formatDhakaDateKey(date: Date): string {
  const d = new Date(date.getTime() + DHAKA_OFFSET_MS);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function formatShortLabel(dateKey: string): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
  return dt.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

export async function GET(request: NextRequest) {
  const authError = await requireAdmin(request);
  if (authError) return authError;

  try {
    const { searchParams } = new URL(request.url);
    const range = searchParams.get("range") || "7d"; // today | 7d | 30d | all
    const includeBots = searchParams.get("includeBots") === "true";
    const filterVisitor = (searchParams.get("visitorId") || "").trim();
    const filterPath = (searchParams.get("path") || "").trim();
    const filterEvent = (searchParams.get("eventType") || "").trim();
    const search = (searchParams.get("search") || "").trim().toLowerCase();

    const collection = await getAnalyticsCollection();
    const ignoredSet = await getIgnoredOwnerVisitorIds();
    const ignoredList = Array.from(ignoredSet);

    const todayStart = getDhakaDayStart(0);
    let rangeStart: Date | null = null;
    if (range === "today") rangeStart = todayStart;
    else if (range === "7d") rangeStart = getDhakaDayStart(6);
    else if (range === "30d") rangeStart = getDhakaDayStart(29);

    const baseFilter: Record<string, unknown> = {};
    if (rangeStart) baseFilter.createdAt = { $gte: rangeStart };
    if (!includeBots) baseFilter.isBot = { $ne: true };
    if (ignoredList.length > 0) baseFilter.visitorId = { $nin: ignoredList };

    // Fetch events within range (cap at 5,000 most recent for blazing-fast response)
    const [events, todayEvents, activeNowDocs, botHits] = await Promise.all([
      collection
        .find(baseFilter, { projection: { _id: 0 } })
        .sort({ createdAt: -1 })
        .limit(5000)
        .toArray(),
      collection
        .find(
          {
            createdAt: { $gte: todayStart },
            ...(!includeBots ? { isBot: { $ne: true } } : {}),
            ...(ignoredList.length > 0 ? { visitorId: { $nin: ignoredList } } : {}),
          },
          { projection: { _id: 0, visitorId: 1, eventType: 1 } }
        )
        .toArray(),
      collection.distinct("visitorId", {
        createdAt: { $gte: new Date(Date.now() - 5 * 60 * 1000) },
        isBot: { $ne: true },
        ...(ignoredList.length > 0 ? { visitorId: { $nin: ignoredList } } : {}),
      }),
      collection.countDocuments({
        ...(rangeStart ? { createdAt: { $gte: rangeStart } } : {}),
        isBot: true,
      }),
    ]);

    // Today KPIs (always shown regardless of range)
    const todayVisitorSet = new Set<string>();
    let todayViews = 0;
    let todayActions = 0;
    for (const ev of todayEvents) {
      todayVisitorSet.add(ev.visitorId);
      if (ev.eventType === "page_view") todayViews++;
      else if (ev.eventType !== "page_leave") todayActions++;
    }

    // Range aggregations
    const uniqueVisitors = new Set<string>();
    let totalViews = 0;
    let totalActions = 0;
    let durationSum = 0;
    let durationCount = 0;

    const pageMap = new Map<string, { views: number; visitors: Set<string> }>();
    const countryMap = new Map<
      string,
      { country: string; countryCode: string; views: number; visitors: Set<string> }
    >();
    const cityMap = new Map<string, { city: string; country: string; views: number }>();
    const referrerMap = new Map<string, number>();
    const deviceMap = new Map<string, number>();
    const browserMap = new Map<string, number>();
    const osMap = new Map<string, number>();
    const sectionMap = new Map<string, number>();
    const actionMap = new Map<
      string,
      { eventType: string; target: string; count: number }
    >();
    const dailyMap = new Map<
      string,
      { views: number; actions: number; visitors: Set<string> }
    >();

    // Seed continuous days for the daily chart
    const chartDays = range === "today" ? 1 : range === "30d" ? 30 : 7;
    for (let i = chartDays - 1; i >= 0; i--) {
      const key = formatDhakaDateKey(getDhakaDayStart(i));
      dailyMap.set(key, { views: 0, actions: 0, visitors: new Set() });
    }

    // Per-visitor journey summary
    interface VisitorSummaryAcc {
      visitorId: string;
      ip: string;
      country: string;
      countryCode: string;
      region: string;
      city: string;
      district: string;
      postal: string;
      isp: string;
      lat?: number;
      lon?: number;
      device: string;
      browser: string;
      os: string;
      screen: string;
      timezone: string;
      referrerSource: string;
      referrer: string;
      firstSeen: Date;
      lastSeen: Date;
      sessions: Set<string>;
      pageViews: number;
      actionsCount: number;
      totalDurationSec: number;
      pages: Set<string>;
      sections: Set<string>;
      lastAction: string;
      isBot: boolean;
    }

    const visitorMap = new Map<string, VisitorSummaryAcc>();
    const allSessions = new Set<string>();

    for (const ev of events) {
      const created = new Date(ev.createdAt);
      uniqueVisitors.add(ev.visitorId);
      if (ev.sessionId) allSessions.add(`${ev.visitorId}:${ev.sessionId}`);

      const dayKey = formatDhakaDateKey(created);
      if (!dailyMap.has(dayKey) && range === "all") {
        dailyMap.set(dayKey, { views: 0, actions: 0, visitors: new Set() });
      }
      const dayBucket = dailyMap.get(dayKey);
      if (dayBucket) {
        dayBucket.visitors.add(ev.visitorId);
      }

      if (ev.eventType === "page_view") {
        totalViews++;
        if (dayBucket) dayBucket.views++;

        const p = ev.path || "/";
        const pageEntry = pageMap.get(p) || { views: 0, visitors: new Set() };
        pageEntry.views++;
        pageEntry.visitors.add(ev.visitorId);
        pageMap.set(p, pageEntry);

        const cKey = ev.country || "Unknown";
        const cEntry = countryMap.get(cKey) || {
          country: cKey,
          countryCode: ev.countryCode || "",
          views: 0,
          visitors: new Set(),
        };
        cEntry.views++;
        cEntry.visitors.add(ev.visitorId);
        countryMap.set(cKey, cEntry);

        const cityKey = `${ev.city || "Unknown"}|${cKey}`;
        const cityEntry = cityMap.get(cityKey) || {
          city: ev.city || "Unknown",
          country: cKey,
          views: 0,
        };
        cityEntry.views++;
        cityMap.set(cityKey, cityEntry);

        const refSrc = ev.referrerSource || "Direct";
        if (refSrc !== "Internal") {
          referrerMap.set(refSrc, (referrerMap.get(refSrc) || 0) + 1);
        }

        deviceMap.set(ev.device || "Desktop", (deviceMap.get(ev.device || "Desktop") || 0) + 1);
        browserMap.set(ev.browser || "Other", (browserMap.get(ev.browser || "Other") || 0) + 1);
        osMap.set(ev.os || "Other", (osMap.get(ev.os || "Other") || 0) + 1);
      } else if (ev.eventType === "page_leave") {
        if (typeof ev.durationSec === "number" && ev.durationSec > 0) {
          durationSum += ev.durationSec;
          durationCount++;
        }
      } else {
        totalActions++;
        if (dayBucket) dayBucket.actions++;

        if (ev.eventType === "section_view" && ev.target) {
          sectionMap.set(ev.target, (sectionMap.get(ev.target) || 0) + 1);
        } else if (ev.target) {
          const aKey = `${ev.eventType}|${ev.target}`;
          const aEntry = actionMap.get(aKey) || {
            eventType: ev.eventType,
            target: ev.target,
            count: 0,
          };
          aEntry.count++;
          actionMap.set(aKey, aEntry);
        }
      }

      // Accumulate per-visitor journey (events are sorted newest -> oldest)
      let v = visitorMap.get(ev.visitorId);
      if (!v) {
        const lastActionLabel =
          ev.eventType === "page_view"
            ? `Viewed ${ev.path}`
            : ev.target
            ? `${ev.eventType.replace("_", " ")}: ${ev.target}`
            : ev.eventType.replace("_", " ");
        v = {
          visitorId: ev.visitorId,
          ip: ev.ip,
          country: ev.country || "Unknown",
          countryCode: ev.countryCode || "",
          region: ev.region || "",
          city: ev.city || "Unknown",
          district: ev.district || "",
          postal: ev.postal || "",
          isp: ev.isp || "",
          lat: ev.lat,
          lon: ev.lon,
          device: ev.device || "Desktop",
          browser: ev.browser || "Other",
          os: ev.os || "Other",
          screen: ev.screen || "",
          timezone: ev.timezone || "",
          referrerSource:
            ev.referrerSource && ev.referrerSource !== "Internal"
              ? ev.referrerSource
              : "Direct",
          referrer: ev.referrer || "",
          firstSeen: created,
          lastSeen: created,
          sessions: new Set<string>(),
          pageViews: 0,
          actionsCount: 0,
          totalDurationSec: 0,
          pages: new Set<string>(),
          sections: new Set<string>(),
          lastAction: lastActionLabel,
          isBot: Boolean(ev.isBot),
        };
        visitorMap.set(ev.visitorId, v);
      }

      if (ev.sessionId) v.sessions.add(ev.sessionId);
      if (!v.district && ev.district) v.district = ev.district;
      if (!v.postal && ev.postal) v.postal = ev.postal;
      if (!v.isp && ev.isp) v.isp = ev.isp;
      if (!v.region && ev.region) v.region = ev.region;
      if (v.lat === undefined && typeof ev.lat === "number") v.lat = ev.lat;
      if (v.lon === undefined && typeof ev.lon === "number") v.lon = ev.lon;

      if (created < v.firstSeen) v.firstSeen = created;
      if (created > v.lastSeen) v.lastSeen = created;
      if (ev.path) v.pages.add(ev.path);
      if (
        v.referrerSource === "Direct" &&
        ev.referrerSource &&
        ev.referrerSource !== "Direct" &&
        ev.referrerSource !== "Internal"
      ) {
        v.referrerSource = ev.referrerSource;
        v.referrer = ev.referrer || "";
      }
      if (!v.screen && ev.screen) v.screen = ev.screen;
      if (ev.eventType === "page_view") v.pageViews++;
      else if (ev.eventType === "page_leave") {
        if (ev.durationSec) v.totalDurationSec += ev.durationSec;
      } else {
        v.actionsCount++;
        if (ev.eventType === "section_view" && ev.target) {
          v.sections.add(ev.target);
        }
      }
    }

    // Filter recent activity feed according to optional drill-down params
    const filteredEvents = events
      .filter((ev: AnalyticsEventRecord) => {
        if (filterVisitor && ev.visitorId !== filterVisitor) return false;
        if (filterPath && ev.path !== filterPath) return false;
        if (filterEvent && ev.eventType !== filterEvent) return false;
        if (search) {
          const hay = [
            ev.visitorId,
            ev.ip,
            ev.country,
            ev.city,
            ev.path,
            ev.target,
            ev.detail,
            ev.referrerSource,
            ev.browser,
            ev.os,
          ]
            .join(" ")
            .toLowerCase();
          if (!hay.includes(search)) return false;
        }
        return true;
      })
      .slice(0, 150)
      .map((ev) => ({
        ...ev,
        createdAt: new Date(ev.createdAt).toISOString(),
      }));

    const dailySeries = Array.from(dailyMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-30)
      .map(([date, stats]) => ({
        date,
        label: formatShortLabel(date),
        views: stats.views,
        actions: stats.actions,
        visitors: stats.visitors.size,
      }));

    const toSortedList = (map: Map<string, number>, limit = 8) =>
      Array.from(map.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, limit)
        .map(([name, count]) => ({ name, count }));

    // Assign stable chronological Visitor #1, #2, ... numbers (oldest firstSeen = Visitor #1)
    const chronoOrder = Array.from(visitorMap.values()).sort(
      (a, b) => a.firstSeen.getTime() - b.firstSeen.getTime()
    );
    const visitorNumMap = new Map<string, number>();
    chronoOrder.forEach((v, idx) => visitorNumMap.set(v.visitorId, idx + 1));

    const visitors = Array.from(visitorMap.values())
      .sort((a, b) => b.lastSeen.getTime() - a.lastSeen.getTime())
      .slice(0, 80)
      .map((v) => {
        const visitsCount = Math.max(1, v.sessions.size);
        return {
          visitorNumber: visitorNumMap.get(v.visitorId) || 1,
          visitorId: v.visitorId,
          ip: v.ip,
          country: v.country,
          countryCode: v.countryCode,
          region: v.region,
          city: v.city,
          district: v.district,
          postal: v.postal,
          isp: v.isp,
          lat: v.lat,
          lon: v.lon,
          device: v.device,
          browser: v.browser,
          os: v.os,
          screen: v.screen,
          timezone: v.timezone,
          referrerSource: v.referrerSource,
          referrer: v.referrer,
          firstSeen: v.firstSeen.toISOString(),
          lastSeen: v.lastSeen.toISOString(),
          visitsCount,
          isReturning: visitsCount > 1,
          pageViews: v.pageViews,
          actionsCount: v.actionsCount,
          totalDurationSec: v.totalDurationSec,
          pages: Array.from(v.pages),
          sections: Array.from(v.sections),
          lastAction: v.lastAction,
          isBot: v.isBot,
        };
      });

    return NextResponse.json({
      success: true,
      range,
      excludedOwnerDevices: ignoredList.length,
      summary: {
        todayVisitors: todayVisitorSet.size,
        todayViews,
        todayActions,
        uniqueVisitors: uniqueVisitors.size,
        totalVisits: Math.max(uniqueVisitors.size, allSessions.size),
        totalViews,
        totalActions,
        totalRequests: events.length,
        activeNow: activeNowDocs.length,
        avgDurationSec:
          durationCount > 0 ? Math.round(durationSum / durationCount) : 0,
        botHits,
      },
      dailySeries,
      topPages: Array.from(pageMap.entries())
        .sort((a, b) => b[1].views - a[1].views)
        .slice(0, 10)
        .map(([path, s]) => ({ path, views: s.views, visitors: s.visitors.size })),
      topCountries: Array.from(countryMap.values())
        .sort((a, b) => b.views - a.views)
        .slice(0, 10)
        .map((c) => ({
          country: c.country,
          countryCode: c.countryCode,
          views: c.views,
          visitors: c.visitors.size,
        })),
      topCities: Array.from(cityMap.values())
        .sort((a, b) => b.views - a.views)
        .slice(0, 10),
      topReferrers: toSortedList(referrerMap, 8),
      devices: toSortedList(deviceMap, 5),
      browsers: toSortedList(browserMap, 6),
      operatingSystems: toSortedList(osMap, 6),
      topSections: toSortedList(sectionMap, 10),
      topActions: Array.from(actionMap.values())
        .sort((a, b) => b.count - a.count)
        .slice(0, 12),
      visitors,
      recentEvents: filteredEvents,
    });
  } catch (error) {
    console.error("GET /api/analytics error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to load analytics." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const authError = await requireAdmin(request);
  if (authError) return authError;

  try {
    const body = await request.json().catch(() => ({}));
    const visitorId = typeof body?.visitorId === "string" ? body.visitorId.trim() : "";
    const purgedCount = visitorId ? await excludeOwnerVisitorId(visitorId) : 0;
    invalidateIgnoredVisitorCache();

    const response = NextResponse.json({
      success: true,
      purgedCount,
    });
    return setOwnerDeviceCookie(response);
  } catch (error) {
    console.error("POST /api/analytics error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to mark owner device." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  const authError = await requireAdmin(request);
  if (authError) return authError;

  try {
    const { searchParams } = new URL(request.url);
    const all = searchParams.get("all") === "true";
    const olderThanDays = Number(searchParams.get("olderThanDays") || "30");

    const collection = await getAnalyticsCollection();

    if (all) {
      const res = await collection.deleteMany({});
      return NextResponse.json({ success: true, deletedCount: res.deletedCount });
    }

    const days = Number.isFinite(olderThanDays)
      ? Math.max(1, Math.min(365, Math.round(olderThanDays)))
      : 30;
    const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    const res = await collection.deleteMany({ createdAt: { $lt: cutoff } });

    return NextResponse.json({ success: true, deletedCount: res.deletedCount });
  } catch (error) {
    console.error("DELETE /api/analytics error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to clear analytics logs." },
      { status: 500 }
    );
  }
}
