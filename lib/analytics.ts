import crypto from "node:crypto";
import { NextRequest } from "next/server";
import { getDb } from "@/lib/mongodb";
import { getClientIp } from "@/lib/rate-limit";
import { sanitizeString } from "@/lib/sanitize";
import { OWNER_DEVICE_COOKIE } from "@/lib/auth";

export const ANALYTICS_COLLECTION =
  process.env.MONGODB_ANALYTICS_COLLECTION || "visitor_analytics";

export type AnalyticsEventType =
  | "page_view"
  | "section_view"
  | "click"
  | "resume_download"
  | "social_click"
  | "project_view"
  | "blog_read"
  | "chat_message"
  | "contact_submit"
  | "theme_change"
  | "page_leave";

export const VALID_EVENT_TYPES = new Set<AnalyticsEventType>([
  "page_view",
  "section_view",
  "click",
  "resume_download",
  "social_click",
  "project_view",
  "blog_read",
  "chat_message",
  "contact_submit",
  "theme_change",
  "page_leave",
]);

export interface AnalyticsEventRecord {
  visitorId: string;
  sessionId: string;
  eventType: AnalyticsEventType;
  path: string;
  target: string;
  detail: string;
  ip: string;
  countryCode: string;
  country: string;
  region: string;
  city: string;
  district?: string;
  postal?: string;
  isp?: string;
  lat?: number;
  lon?: number;
  timezone: string;
  language: string;
  referrer: string;
  referrerSource: string;
  device: "Desktop" | "Mobile" | "Tablet" | "Bot";
  browser: string;
  os: string;
  screen: string;
  isBot: boolean;
  durationSec?: number;
  createdAt: Date;
}

let indexesEnsured = false;
let ignoredIdsCache: { ids: Set<string>; expiresAt: number } = {
  ids: new Set(),
  expiresAt: 0,
};

export async function getIgnoredOwnerVisitorIds(): Promise<Set<string>> {
  if (Date.now() < ignoredIdsCache.expiresAt) {
    return ignoredIdsCache.ids;
  }
  try {
    const db = await getDb();
    const secColName =
      process.env.MONGODB_SECURITY_COLLECTION || "admin_security";
    const doc = await db
      .collection(secColName)
      .findOne(
        { doc_id: "admin_security_config" },
        { projection: { _id: 0, ignoredVisitorIds: 1 } }
      );
    const ids = new Set<string>(
      Array.isArray(doc?.ignoredVisitorIds)
        ? doc.ignoredVisitorIds.map((v: unknown) => String(v || "").trim()).filter(Boolean)
        : []
    );
    ignoredIdsCache = { ids, expiresAt: Date.now() + 60 * 1000 };
    return ids;
  } catch {
    return ignoredIdsCache.ids;
  }
}

export function invalidateIgnoredVisitorCache() {
  ignoredIdsCache.expiresAt = 0;
}

interface IpGeoInfo {
  countryCode: string;
  country: string;
  region: string;
  city: string;
  district: string;
  postal: string;
  isp: string;
  lat?: number;
  lon?: number;
  timezone: string;
}

const ipGeoCache = new Map<string, { data: IpGeoInfo; expiresAt: number }>();

function isPrivateOrLocalIp(ip: string): boolean {
  const clean = (ip || "").trim().replace(/^::ffff:/, "");
  if (
    !clean ||
    clean === "unknown" ||
    clean === "127.0.0.1" ||
    clean === "::1" ||
    clean.startsWith("10.") ||
    clean.startsWith("192.168.") ||
    clean.startsWith("fc") ||
    clean.startsWith("fd") ||
    clean.startsWith("fe80:")
  ) {
    return true;
  }
  const m172 = clean.match(/^172\.(\d+)\./);
  if (m172) {
    const oct = Number(m172[1]);
    if (oct >= 16 && oct <= 31) return true;
  }
  return false;
}

/**
 * Resolve detailed IP Geolocation (Country, Region/Division, City, District/Area,
 * Postal/ZIP, ISP/Org, and Lat/Lon coordinates) with 24h in-memory caching.
 * Works seamlessly on VPS behind Nginx (where Vercel geo headers do not exist).
 */
async function lookupIpGeo(rawIp: string): Promise<IpGeoInfo | null> {
  const ip = (rawIp || "").trim().replace(/^::ffff:/, "");
  if (isPrivateOrLocalIp(ip)) return null;

  const cached = ipGeoCache.get(ip);
  if (cached && Date.now() < cached.expiresAt) {
    return cached.data;
  }

  // Primary: ip-api.com (provides district, zip, isp, org, lat, lon for free)
  try {
    const res = await fetch(
      `http://ip-api.com/json/${encodeURIComponent(
        ip
      )}?fields=status,country,countryCode,regionName,city,district,zip,lat,lon,isp,org,timezone`,
      { signal: AbortSignal.timeout(2500), cache: "no-store" }
    );
    if (res.ok) {
      const json = await res.json();
      if (json?.status === "success") {
        const info: IpGeoInfo = {
          countryCode: String(json.countryCode || "").toUpperCase(),
          country: String(json.country || ""),
          region: String(json.regionName || ""),
          city: String(json.city || ""),
          district: String(json.district || ""),
          postal: String(json.zip || ""),
          isp: String(json.isp || json.org || ""),
          lat: typeof json.lat === "number" ? json.lat : undefined,
          lon: typeof json.lon === "number" ? json.lon : undefined,
          timezone: String(json.timezone || ""),
        };
        ipGeoCache.set(ip, { data: info, expiresAt: Date.now() + 24 * 60 * 60 * 1000 });
        return info;
      }
    }
  } catch {
    // Fall through to backup provider
  }

  // Backup: ipwho.is (HTTPS, free, no API key required)
  try {
    const res = await fetch(`https://ipwho.is/${encodeURIComponent(ip)}`, {
      signal: AbortSignal.timeout(2500),
      cache: "no-store",
    });
    if (res.ok) {
      const json = await res.json();
      if (json?.success) {
        const info: IpGeoInfo = {
          countryCode: String(json.country_code || "").toUpperCase(),
          country: String(json.country || ""),
          region: String(json.region || ""),
          city: String(json.city || ""),
          district: "",
          postal: String(json.postal || ""),
          isp: String(json.connection?.isp || json.connection?.org || ""),
          lat: typeof json.latitude === "number" ? json.latitude : undefined,
          lon: typeof json.longitude === "number" ? json.longitude : undefined,
          timezone: String(json.timezone?.id || ""),
        };
        ipGeoCache.set(ip, { data: info, expiresAt: Date.now() + 24 * 60 * 60 * 1000 });
        return info;
      }
    }
  } catch {
    // Non-blocking fallback
  }

  return null;
}

export async function getAnalyticsCollection() {
  const db = await getDb();
  const collection = db.collection<AnalyticsEventRecord>(ANALYTICS_COLLECTION);

  if (!indexesEnsured) {
    indexesEnsured = true;
    // Fire-and-forget index creation; auto-expire logs after 90 days to protect free-tier storage
    Promise.all([
      collection.createIndex(
        { createdAt: 1 },
        { expireAfterSeconds: 60 * 60 * 24 * 90 }
      ),
      collection.createIndex({ createdAt: -1, isBot: 1 }),
      collection.createIndex({ visitorId: 1, createdAt: -1 }),
      collection.createIndex({ path: 1, eventType: 1 }),
    ]).catch((err) => {
      indexesEnsured = false;
      console.warn("Analytics index setup warning:", err?.message || err);
    });
  }

  return collection;
}

const BOT_PATTERN =
  /bot|crawler|spider|slurp|googlebot|bingbot|yandex|duckduckbot|baiduspider|facebookexternalhit|twitterbot|linkedinbot|whatsapp|telegrambot|headless|lighthouse|vercel-screenshot|uptimerobot|pingdom|curl|wget|python-requests/i;

export function parseUserAgent(uaRaw: string): {
  device: "Desktop" | "Mobile" | "Tablet" | "Bot";
  browser: string;
  os: string;
  isBot: boolean;
} {
  const ua = uaRaw || "";
  const isBot = BOT_PATTERN.test(ua);

  let device: "Desktop" | "Mobile" | "Tablet" | "Bot" = "Desktop";
  if (isBot) {
    device = "Bot";
  } else if (/ipad|tablet|playbook|silk|(android(?!.*mobile))/i.test(ua)) {
    device = "Tablet";
  } else if (/mobile|iphone|ipod|android|blackberry|iemobile|opera mini/i.test(ua)) {
    device = "Mobile";
  }

  let browser = "Other";
  if (isBot) browser = "Crawler / Bot";
  else if (/edg\//i.test(ua)) browser = "Edge";
  else if (/opr\/|opera/i.test(ua)) browser = "Opera";
  else if (/chrome|crios/i.test(ua) && !/edg\//i.test(ua)) browser = "Chrome";
  else if (/firefox|fxios/i.test(ua)) browser = "Firefox";
  else if (/safari/i.test(ua) && !/chrome|crios/i.test(ua)) browser = "Safari";

  let os = "Other";
  if (/windows/i.test(ua)) os = "Windows";
  else if (/iphone|ipad|ipod/i.test(ua)) os = "iOS";
  else if (/android/i.test(ua)) os = "Android";
  else if (/mac os x|macintosh/i.test(ua)) os = "macOS";
  else if (/linux/i.test(ua)) os = "Linux";

  return { device, browser, os, isBot };
}

export function resolveCountryName(code: string): string {
  const upper = (code || "").trim().toUpperCase();
  if (!upper || upper === "XX" || upper === "T1" || upper.length !== 2) {
    return "Unknown";
  }
  try {
    const dn = new Intl.DisplayNames(["en"], { type: "region" });
    return dn.of(upper) || upper;
  } catch {
    return upper;
  }
}

export function normalizeReferrer(rawRef: string, currentHost?: string): {
  referrer: string;
  source: string;
} {
  const cleaned = sanitizeString(rawRef, 500);
  if (!cleaned) return { referrer: "", source: "Direct" };

  try {
    const parsed = new URL(cleaned);
    const host = parsed.hostname.replace(/^www\./, "").toLowerCase();
    const ownHost = (currentHost || "").replace(/^www\./, "").split(":")[0].toLowerCase();

    if (ownHost && host === ownHost) {
      return { referrer: cleaned, source: "Internal" };
    }
    if (host.includes("google.")) return { referrer: cleaned, source: "Google Search" };
    if (host.includes("bing.")) return { referrer: cleaned, source: "Bing Search" };
    if (host.includes("duckduckgo.")) return { referrer: cleaned, source: "DuckDuckGo" };
    if (host.includes("linkedin.") || host === "lnkd.in")
      return { referrer: cleaned, source: "LinkedIn" };
    if (host.includes("github.")) return { referrer: cleaned, source: "GitHub" };
    if (host.includes("facebook.") || host === "fb.com" || host === "m.facebook.com" || host === "l.facebook.com")
      return { referrer: cleaned, source: "Facebook" };
    if (host.includes("instagram.") || host === "l.instagram.com")
      return { referrer: cleaned, source: "Instagram" };
    if (host === "t.co" || host.includes("twitter.") || host === "x.com")
      return { referrer: cleaned, source: "X / Twitter" };
    if (host.includes("youtube.") || host === "youtu.be")
      return { referrer: cleaned, source: "YouTube" };
    if (host.includes("chatgpt.") || host.includes("openai."))
      return { referrer: cleaned, source: "ChatGPT" };
    if (host.includes("localhost") || host === "127.0.0.1")
      return { referrer: cleaned, source: "Local Dev" };

    return { referrer: cleaned, source: host };
  } catch {
    return { referrer: cleaned, source: "Direct" };
  }
}

function safeDecode(val: string | null): string {
  if (!val) return "";
  try {
    return decodeURIComponent(val).trim();
  } catch {
    return val.trim();
  }
}

export function buildFallbackVisitorId(ip: string, ua: string): string {
  const hash = crypto
    .createHash("sha256")
    .update(`${ip}|${ua}`)
    .digest("hex")
    .slice(0, 8);
  return `V-${hash}`;
}

export interface RecordEventInput {
  visitorId?: string;
  sessionId?: string;
  eventType: AnalyticsEventType;
  path?: string;
  target?: string;
  detail?: string;
  referrer?: string;
  screen?: string;
  timezone?: string;
  language?: string;
  durationSec?: number;
}

/**
 * Record a visitor event cleanly into MongoDB `visitor_analytics`.
 * Safe to call from public tracking API, chat API, or contact API.
 */
export async function recordAnalyticsEvent(
  request: NextRequest,
  input: RecordEventInput
): Promise<boolean> {
  try {
    const path = sanitizeString(input.path || "/", 200) || "/";
    // Never track admin workspace pages
    if (path.startsWith("/ad-vault-087x") || path.startsWith("/admin")) {
      return false;
    }

    // Never track owner's own passkey/admin devices!
    if (
      request.cookies.get(OWNER_DEVICE_COOKIE)?.value === "1" ||
      Boolean(request.cookies.get("admin_session")?.value)
    ) {
      return false;
    }

    const ip = getClientIp(request).replace(/^::ffff:/, "");
    const ua = request.headers.get("user-agent") || "";
    const { device, browser, os, isBot } = parseUserAgent(ua);

    const headerCountryCode = (
      request.headers.get("x-vercel-ip-country") ||
      request.headers.get("cf-ipcountry") ||
      ""
    )
      .trim()
      .toUpperCase();

    const headerCity = safeDecode(
      request.headers.get("x-vercel-ip-city") ||
        request.headers.get("cf-ipcity")
    );
    const headerRegion = safeDecode(
      request.headers.get("x-vercel-ip-country-region") ||
        request.headers.get("cf-region")
    );
    const headerLat = Number(request.headers.get("x-vercel-ip-latitude") || "");
    const headerLon = Number(request.headers.get("x-vercel-ip-longitude") || "");
    const headerTz = safeDecode(request.headers.get("x-vercel-ip-timezone"));

    // Enrich with server-side IP GeoIP (essential on VPS behind Nginx for city, area/district, ISP & map coords!)
    const ipGeo = await lookupIpGeo(ip);

    const countryCode = headerCountryCode || ipGeo?.countryCode || "";
    const rawCity = ipGeo?.city || headerCity || "";
    const rawRegion = ipGeo?.region || headerRegion || "";
    const district = sanitizeString(ipGeo?.district || "", 80);
    const postal = sanitizeString(ipGeo?.postal || "", 24);
    const isp = sanitizeString(ipGeo?.isp || "", 100);
    const lat =
      typeof ipGeo?.lat === "number"
        ? ipGeo.lat
        : Number.isFinite(headerLat) && headerLat !== 0
        ? headerLat
        : undefined;
    const lon =
      typeof ipGeo?.lon === "number"
        ? ipGeo.lon
        : Number.isFinite(headerLon) && headerLon !== 0
        ? headerLon
        : undefined;

    const timezone = sanitizeString(
      input.timezone || ipGeo?.timezone || headerTz || "",
      80
    );

    const isLocalIp = isPrivateOrLocalIp(ip);

    const country =
      ipGeo?.country ||
      (countryCode
        ? resolveCountryName(countryCode)
        : isLocalIp
        ? timezone === "Asia/Dhaka"
          ? "Bangladesh (Local)"
          : "Localhost"
        : timezone.includes("Dhaka")
        ? "Bangladesh"
        : "Unknown");

    const city =
      rawCity ||
      (isLocalIp
        ? timezone.split("/")[1]?.replace(/_/g, " ") || "Local Machine"
        : timezone.split("/")[1]?.replace(/_/g, " ") || "Unknown");

    const host = request.headers.get("host") || "";
    const { referrer, source } = normalizeReferrer(
      input.referrer || request.headers.get("referer") || "",
      host
    );

    const cookieVisitorId = sanitizeString(
      request.cookies.get("ad_vid")?.value || "",
      40
    );
    const cleanVisitorId =
      cookieVisitorId ||
      sanitizeString(input.visitorId || "", 40) ||
      buildFallbackVisitorId(ip, ua);

    // Skip if this visitorId belongs to a registered passkey/owner device
    const ignoredIds = await getIgnoredOwnerVisitorIds();
    if (ignoredIds.has(cleanVisitorId)) {
      return false;
    }
    const cleanSessionId =
      sanitizeString(input.sessionId || "", 40) || cleanVisitorId;

    const language = sanitizeString(
      input.language ||
        request.headers.get("accept-language")?.split(",")[0] ||
        "",
      30
    );

    const durationSec =
      typeof input.durationSec === "number" && Number.isFinite(input.durationSec)
        ? Math.min(3600, Math.max(0, Math.round(input.durationSec)))
        : undefined;

    const doc: AnalyticsEventRecord = {
      visitorId: cleanVisitorId,
      sessionId: cleanSessionId,
      eventType: VALID_EVENT_TYPES.has(input.eventType)
        ? input.eventType
        : "click",
      path,
      target: sanitizeString(input.target || "", 160),
      detail: sanitizeString(input.detail || "", 280),
      ip,
      countryCode: countryCode || (country.startsWith("Bangladesh") ? "BD" : ""),
      country,
      region: rawRegion,
      city,
      ...(district ? { district } : {}),
      ...(postal ? { postal } : {}),
      ...(isp ? { isp } : {}),
      ...(lat !== undefined ? { lat } : {}),
      ...(lon !== undefined ? { lon } : {}),
      timezone,
      language,
      referrer,
      referrerSource: source,
      device,
      browser,
      os,
      screen: sanitizeString(input.screen || "", 32),
      isBot,
      ...(durationSec !== undefined ? { durationSec } : {}),
      createdAt: new Date(),
    };

    const collection = await getAnalyticsCollection();
    await collection.insertOne(doc);
    return true;
  } catch (err) {
    console.warn("Analytics record skipped:", (err as Error)?.message || err);
    return false;
  }
}
