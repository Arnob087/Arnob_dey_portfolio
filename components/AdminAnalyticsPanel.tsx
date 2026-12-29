"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Activity,
  Users,
  Eye,
  MousePointerClick,
  Globe,
  MapPin,
  Clock,
  RefreshCw,
  Search,
  Smartphone,
  Monitor,
  Tablet,
  Bot,
  Trash2,
  ExternalLink,
  MessageSquare,
  Mail,
  FileDown,
  Layers,
  Filter,
  X,
  ArrowUpRight,
  Compass,
} from "lucide-react";

type RangeKey = "today" | "7d" | "30d" | "all";

interface AnalyticsResponse {
  success: boolean;
  range: string;
  excludedOwnerDevices?: number;
  summary: {
    todayVisitors: number;
    todayViews: number;
    todayActions: number;
    uniqueVisitors: number;
    totalVisits?: number;
    totalViews: number;
    totalActions: number;
    totalRequests: number;
    activeNow: number;
    avgDurationSec: number;
    botHits: number;
  };
  dailySeries: {
    date: string;
    label: string;
    views: number;
    actions: number;
    visitors: number;
  }[];
  topPages: { path: string; views: number; visitors: number }[];
  topCountries: {
    country: string;
    countryCode: string;
    views: number;
    visitors: number;
  }[];
  topCities: { city: string; country: string; views: number }[];
  topReferrers: { name: string; count: number }[];
  devices: { name: string; count: number }[];
  browsers: { name: string; count: number }[];
  operatingSystems: { name: string; count: number }[];
  topSections: { name: string; count: number }[];
  topActions: { eventType: string; target: string; count: number }[];
  visitors: {
    visitorNumber?: number;
    visitorId: string;
    ip: string;
    country: string;
    countryCode: string;
    region?: string;
    city: string;
    district?: string;
    postal?: string;
    isp?: string;
    lat?: number;
    lon?: number;
    device: string;
    browser: string;
    os: string;
    screen: string;
    timezone: string;
    referrerSource: string;
    referrer: string;
    firstSeen: string;
    lastSeen: string;
    visitsCount?: number;
    isReturning?: boolean;
    pageViews: number;
    actionsCount: number;
    totalDurationSec: number;
    pages: string[];
    sections: string[];
    lastAction: string;
    isBot: boolean;
  }[];
  recentEvents: {
    visitorId: string;
    sessionId: string;
    eventType: string;
    path: string;
    target: string;
    detail: string;
    ip: string;
    countryCode: string;
    country: string;
    city: string;
    referrerSource: string;
    device: string;
    browser: string;
    os: string;
    screen: string;
    durationSec?: number;
    createdAt: string;
  }[];
}

function countryCodeToFlag(code: string): string {
  const c = (code || "").trim().toUpperCase();
  if (c.length !== 2) return "🌐";
  return String.fromCodePoint(...[...c].map((ch) => 127397 + ch.charCodeAt(0)));
}

function formatDuration(sec: number): string {
  if (!sec || sec <= 0) return "—";
  if (sec < 60) return `${sec}s`;
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return s > 0 ? `${m}m ${s}s` : `${m}m`;
}

function formatDhakaTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString("en-GB", {
      timeZone: "Asia/Dhaka",
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: true,
    });
  } catch {
    return iso;
  }
}

function formatRelative(iso: string): string {
  const diffSec = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return `${Math.floor(diffSec / 86400)}d ago`;
}

function formatDetailedLocation(v: {
  district?: string;
  city?: string;
  region?: string;
  country?: string;
  postal?: string;
}): string {
  const parts: string[] = [];
  if (v.district) parts.push(v.district);
  if (v.city && !parts.includes(v.city)) parts.push(v.city);
  if (v.region && v.region !== v.city && !parts.includes(v.region)) {
    parts.push(v.region);
  }
  if (v.country && !parts.includes(v.country)) parts.push(v.country);
  const base = parts.filter(Boolean).join(", ") || "Unknown Location";
  return v.postal ? `${base} (${v.postal})` : base;
}

function buildOsmEmbedUrl(lat: number, lon: number): string {
  const delta = 0.035;
  const bbox = `${(lon - delta).toFixed(5)},${(lat - delta).toFixed(5)},${(
    lon + delta
  ).toFixed(5)},${(lat + delta).toFixed(5)}`;
  return `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(
    bbox
  )}&layer=mapnik&marker=${lat.toFixed(5)},${lon.toFixed(5)}`;
}

const EVENT_BADGE_STYLES: Record<string, { label: string; cls: string }> = {
  page_view: { label: "Page View", cls: "bg-indigo-50 text-indigo-700 border-indigo-200" },
  section_view: { label: "Section", cls: "bg-sky-50 text-sky-700 border-sky-200" },
  click: { label: "Click", cls: "bg-slate-100 text-slate-700 border-slate-200" },
  project_view: { label: "Project", cls: "bg-violet-50 text-violet-700 border-violet-200" },
  blog_read: { label: "Blog Read", cls: "bg-amber-50 text-amber-700 border-amber-200" },
  resume_download: { label: "Resume PDF", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  social_click: { label: "Social Link", cls: "bg-cyan-50 text-cyan-700 border-cyan-200" },
  chat_message: { label: "AI Chat", cls: "bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200" },
  contact_submit: { label: "Contact Msg", cls: "bg-rose-50 text-rose-700 border-rose-200" },
  theme_change: { label: "Theme / Color", cls: "bg-lime-50 text-lime-700 border-lime-200" },
  page_leave: { label: "Time Spent", cls: "bg-zinc-100 text-zinc-600 border-zinc-200" },
};

const DeviceIcon: React.FC<{ device: string }> = ({ device }) => {
  if (device === "Mobile") return <Smartphone size={13} className="text-cyan-600" />;
  if (device === "Tablet") return <Tablet size={13} className="text-violet-600" />;
  if (device === "Bot") return <Bot size={13} className="text-amber-600" />;
  return <Monitor size={13} className="text-indigo-600" />;
};

const AdminAnalyticsPanel: React.FC = () => {
  const [range, setRange] = useState<RangeKey>("7d");
  const [includeBots, setIncludeBots] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [subView, setSubView] = useState<"visitors" | "events">("visitors");

  const [selectedVisitor, setSelectedVisitor] = useState<string>("");
  const [openMapVisitorId, setOpenMapVisitorId] = useState<string>("");
  const [eventFilter, setEventFilter] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const [analytics, setAnalytics] = useState<AnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [clearing, setClearing] = useState(false);

  const fetchAnalytics = useCallback(
    async (silent = false) => {
      if (silent) setRefreshing(true);
      else setLoading(true);
      setError("");

      try {
        const params = new URLSearchParams({
          range,
          includeBots: includeBots ? "true" : "false",
        });
        if (selectedVisitor) params.set("visitorId", selectedVisitor);
        if (eventFilter) params.set("eventType", eventFilter);
        if (searchQuery.trim()) params.set("search", searchQuery.trim());

        const res = await fetch(`/api/analytics?${params.toString()}`, {
          credentials: "same-origin",
          cache: "no-store",
        });
        const json = await res.json();
        if (!res.ok || !json.success) {
          setError(json.error || "Failed to load visitor analytics.");
        } else {
          setAnalytics(json);
        }
      } catch {
        setError("Network error while loading analytics.");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [range, includeBots, selectedVisitor, eventFilter, searchQuery]
  );

  useEffect(() => {
    // Run once on mount: mark this authenticated admin/passkey browser as Owner Device
    // and purge any previously logged self-visits from Visitor Analytics.
    try {
      window.localStorage.setItem("ad_owner_device", "1");
      const vid = window.localStorage.getItem("ad_portfolio_vid") || "";
      fetch("/api/analytics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ visitorId: vid }),
        credentials: "same-origin",
      })
        .then((r) => r.json())
        .then((j) => {
          if (j?.purgedCount > 0) fetchAnalytics(true);
        })
        .catch(() => {});
    } catch {
      // non-blocking
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    fetchAnalytics(false);
  }, [fetchAnalytics]);

  useEffect(() => {
    if (!autoRefresh) return;
    const id = window.setInterval(() => {
      fetchAnalytics(true);
    }, 15000);
    return () => window.clearInterval(id);
  }, [autoRefresh, fetchAnalytics]);

  const handleClearLogs = async (all: boolean) => {
    const confirmed = window.confirm(
      all
        ? "Clear ALL visitor analytics records? This cannot be undone."
        : "Delete analytics records older than 30 days?"
    );
    if (!confirmed) return;

    setClearing(true);
    try {
      const url = all ? "/api/analytics?all=true" : "/api/analytics?olderThanDays=30";
      const res = await fetch(url, { method: "DELETE", credentials: "same-origin" });
      if (res.ok) {
        setSelectedVisitor("");
        await fetchAnalytics(true);
      }
    } finally {
      setClearing(false);
    }
  };

  const inspectVisitor = (vid: string) => {
    setSelectedVisitor(vid);
    setSubView("events");
  };

  const summary = analytics?.summary;
  const maxDaily = Math.max(
    1,
    ...(analytics?.dailySeries || []).map((d) => d.views + d.actions)
  );

  return (
    <div className="space-y-8">
      {/* ── Header & Filter Controls ───────────────────────── */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 pb-5 border-b border-slate-100">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h2 className="font-display text-2xl font-bold text-slate-900 flex items-center gap-2.5">
              <Activity size={22} className="text-indigo-600" />
              Live Visitor Analytics &amp; Activity
            </h2>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-bold">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              {summary?.activeNow ?? 0} Active Now
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-[11px] font-bold">
              Your Passkey / Admin Devices Excluded
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Real-time MongoDB tracking — see who visited, from where, which pages/sections they read, and every action they took (Asia/Dhaka time).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Range Pills */}
          <div className="inline-flex bg-slate-100 p-1 rounded-xl">
            {(
              [
                { id: "today", label: "Today" },
                { id: "7d", label: "7 Days" },
                { id: "30d", label: "30 Days" },
                { id: "all", label: "All Time" },
              ] as { id: RangeKey; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setRange(opt.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  range === opt.id
                    ? "bg-white text-indigo-700 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setIncludeBots((b) => !b)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold transition-colors ${
              includeBots
                ? "bg-amber-50 border-amber-300 text-amber-800"
                : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
            }`}
            title="Toggle crawler/bot hits"
          >
            <Bot size={13} />
            Bots ({summary?.botHits ?? 0})
          </button>

          <button
            type="button"
            onClick={() => setAutoRefresh((a) => !a)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold transition-colors ${
              autoRefresh
                ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                : "bg-white border-slate-200 text-slate-600"
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                autoRefresh ? "bg-emerald-500 animate-pulse" : "bg-slate-400"
              }`}
            />
            Auto 15s
          </button>

          <button
            type="button"
            onClick={() => fetchAnalytics(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 text-xs font-bold transition-colors disabled:opacity-60"
          >
            <RefreshCw size={13} className={refreshing ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium">
          {error}
        </div>
      )}

      {loading && !analytics ? (
        <div className="py-20 text-center space-y-3">
          <RefreshCw size={28} className="animate-spin text-indigo-600 mx-auto" />
          <p className="text-sm text-slate-500 font-medium">
            Loading live visitor analytics from MongoDB…
          </p>
        </div>
      ) : analytics ? (
        <>
          {/* ── 5 KPI Summary Cards ────────────────────────── */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
            <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-50 to-white border border-emerald-200/80">
              <div className="flex items-center justify-between text-emerald-700 mb-2">
                <span className="text-[10px] font-bold uppercase tracking-wider">
                  Today&apos;s Visitors
                </span>
                <Users size={15} />
              </div>
              <p className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
                {analytics.summary.todayVisitors}
              </p>
              <p className="text-[11px] text-slate-500 mt-1">
                {analytics.summary.todayViews} views · {analytics.summary.todayActions} actions
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-gradient-to-br from-indigo-50 to-white border border-indigo-200/80">
              <div className="flex items-center justify-between text-indigo-700 mb-2">
                <span className="text-[10px] font-bold uppercase tracking-wider">
                  Unique Visitors
                </span>
                <Compass size={15} />
              </div>
              <p className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
                {analytics.summary.uniqueVisitors}
              </p>
              <p className="text-[11px] text-slate-500 mt-1">
                {analytics.summary.totalVisits ?? analytics.summary.uniqueVisitors} total sessions ({range.toUpperCase()})
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-gradient-to-br from-sky-50 to-white border border-sky-200/80">
              <div className="flex items-center justify-between text-sky-700 mb-2">
                <span className="text-[10px] font-bold uppercase tracking-wider">
                  Page Views
                </span>
                <Eye size={15} />
              </div>
              <p className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
                {analytics.summary.totalViews}
              </p>
              <p className="text-[11px] text-slate-500 mt-1">
                {analytics.summary.totalRequests} total tracked events
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-gradient-to-br from-violet-50 to-white border border-violet-200/80">
              <div className="flex items-center justify-between text-violet-700 mb-2">
                <span className="text-[10px] font-bold uppercase tracking-wider">
                  Interactions
                </span>
                <MousePointerClick size={15} />
              </div>
              <p className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
                {analytics.summary.totalActions}
              </p>
              <p className="text-[11px] text-slate-500 mt-1">
                Clicks, scrolls, chat, downloads
              </p>
            </div>

            <div className="col-span-2 lg:col-span-1 p-4 rounded-2xl bg-gradient-to-br from-amber-50 to-white border border-amber-200/80">
              <div className="flex items-center justify-between text-amber-700 mb-2">
                <span className="text-[10px] font-bold uppercase tracking-wider">
                  Avg Stay Time
                </span>
                <Clock size={15} />
              </div>
              <p className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
                {formatDuration(analytics.summary.avgDurationSec)}
              </p>
              <p className="text-[11px] text-slate-500 mt-1">
                Average per page session
              </p>
            </div>
          </div>

          {/* ── Daily Traffic Bar Chart ────────────────────── */}
          <div className="p-5 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Daily Traffic &amp; Activity Trend
                </h3>
                <p className="text-xs text-slate-500">
                  Hover any day bar to see exact visitors, page views, and actions.
                </p>
              </div>
              <div className="flex items-center gap-4 text-[11px] font-semibold text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-indigo-600" /> Page Views
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-cyan-400" /> Actions
                </span>
              </div>
            </div>

            <div className="h-44 flex items-end gap-1.5 sm:gap-2.5 pt-4 overflow-x-auto pb-1">
              {analytics.dailySeries.map((day) => {
                const total = day.views + day.actions;
                const viewPct = Math.round((day.views / maxDaily) * 100);
                const actPct = Math.round((day.actions / maxDaily) * 100);
                return (
                  <div
                    key={day.date}
                    className="group relative flex-1 min-w-[26px] h-full flex flex-col items-center justify-end gap-1.5"
                  >
                    {/* Tooltip */}
                    <div className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute -top-2 left-1/2 -translate-x-1/2 z-20 whitespace-nowrap bg-slate-900 text-white text-[10px] font-mono px-2.5 py-1.5 rounded-lg shadow-lg">
                      {day.label}: {day.visitors} visitors · {day.views} views · {day.actions} actions
                    </div>

                    <div className="w-full max-w-[38px] flex-1 flex flex-col justify-end gap-0.5">
                      {day.actions > 0 && (
                        <div
                          style={{ height: `${Math.max(4, actPct)}%` }}
                          className="w-full rounded-t-md bg-cyan-400/90 transition-all"
                        />
                      )}
                      {day.views > 0 ? (
                        <div
                          style={{ height: `${Math.max(6, viewPct)}%` }}
                          className={`w-full bg-indigo-600 transition-all ${
                            day.actions > 0 ? "rounded-b-md" : "rounded-md"
                          }`}
                        />
                      ) : total === 0 ? (
                        <div className="w-full h-[3px] rounded-full bg-slate-200" />
                      ) : null}
                    </div>
                    <span className="text-[10px] font-mono text-slate-500 truncate max-w-full">
                      {day.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* ── 4 Breakdown Cards (Locations, Sources, Pages, Devices) ── */}
          <div className="grid md:grid-cols-2 gap-5">
            {/* 1. Locations (Countries & Cities) */}
            <div className="p-5 rounded-2xl border border-slate-200 bg-white space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <MapPin size={15} className="text-indigo-600" />
                  Locations (Countries &amp; Cities)
                </h3>
                <span className="text-[10px] font-mono text-slate-400 uppercase">
                  By Page Views
                </span>
              </div>

              {analytics.topCountries.length > 0 ? (
                <div className="space-y-2.5">
                  {analytics.topCountries.map((c) => {
                    const pct = Math.max(
                      6,
                      Math.round((c.views / Math.max(1, analytics.summary.totalViews)) * 100)
                    );
                    return (
                      <div key={c.country} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-800 flex items-center gap-1.5">
                            <span>{countryCodeToFlag(c.countryCode)}</span>
                            {c.country}
                          </span>
                          <span className="font-mono text-slate-500">
                            {c.visitors} visitors · {c.views} views
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-indigo-500"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}

                  {analytics.topCities.length > 0 && (
                    <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-1.5">
                      {analytics.topCities.slice(0, 6).map((ct) => (
                        <span
                          key={`${ct.city}-${ct.country}`}
                          className="px-2.5 py-1 rounded-lg bg-slate-100 text-[11px] text-slate-700 font-medium"
                        >
                          {ct.city} ({ct.views})
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-xs text-slate-400 py-4">
                  No location data recorded in this range yet.
                </p>
              )}
            </div>

            {/* 2. Traffic Sources & Devices */}
            <div className="p-5 rounded-2xl border border-slate-200 bg-white space-y-5">
              <div className="space-y-3">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Globe size={15} className="text-cyan-600" />
                  Traffic Sources (Referrers)
                </h3>
                {analytics.topReferrers.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {analytics.topReferrers.map((ref) => (
                      <span
                        key={ref.name}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cyan-50/70 border border-cyan-200/70 text-xs font-semibold text-slate-800"
                      >
                        {ref.name}
                        <span className="font-mono text-[11px] text-cyan-700 bg-white px-1.5 py-0.5 rounded-md">
                          {ref.count}
                        </span>
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400">No referrer data yet.</p>
                )}
              </div>

              <div className="pt-4 border-t border-slate-100 grid grid-cols-3 gap-3">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                    Devices
                  </p>
                  <div className="space-y-1">
                    {analytics.devices.map((d) => (
                      <div key={d.name} className="flex items-center justify-between text-xs">
                        <span className="flex items-center gap-1 text-slate-700">
                          <DeviceIcon device={d.name} /> {d.name}
                        </span>
                        <span className="font-mono text-slate-500">{d.count}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                    Browsers
                  </p>
                  <div className="space-y-1">
                    {analytics.browsers.slice(0, 4).map((b) => (
                      <div key={b.name} className="flex items-center justify-between text-xs">
                        <span className="text-slate-700 truncate">{b.name}</span>
                        <span className="font-mono text-slate-500">{b.count}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                    OS
                  </p>
                  <div className="space-y-1">
                    {analytics.operatingSystems.slice(0, 4).map((o) => (
                      <div key={o.name} className="flex items-center justify-between text-xs">
                        <span className="text-slate-700 truncate">{o.name}</span>
                        <span className="font-mono text-slate-500">{o.count}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* 3. Top Pages & Homepage Sections Read */}
            <div className="p-5 rounded-2xl border border-slate-200 bg-white space-y-4">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Layers size={15} className="text-violet-600" />
                Most Visited Pages &amp; Sections
              </h3>

              {analytics.topPages.length > 0 ? (
                <div className="space-y-2">
                  {analytics.topPages.map((pg) => (
                    <div
                      key={pg.path}
                      className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 text-xs"
                    >
                      <span className="font-mono font-bold text-indigo-700">
                        {pg.path}
                      </span>
                      <span className="font-mono text-slate-600">
                        {pg.views} views · {pg.visitors} users
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-400">No page views yet.</p>
              )}

              {analytics.topSections.length > 0 && (
                <div className="pt-3 border-t border-slate-100 space-y-2">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Sections Scrolled &amp; Read
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {analytics.topSections.map((sec) => (
                      <span
                        key={sec.name}
                        className="px-2.5 py-1 rounded-lg bg-violet-50 text-violet-700 border border-violet-200/70 text-[11px] font-semibold"
                      >
                        {sec.name} · {sec.count}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* 4. Top Visitor Actions (What people clicked/did most) */}
            <div className="p-5 rounded-2xl border border-slate-200 bg-white space-y-4">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <MousePointerClick size={15} className="text-emerald-600" />
                Top Visitor Actions &amp; Clicks
              </h3>

              {analytics.topActions.length > 0 ? (
                <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                  {analytics.topActions.map((act) => {
                    const badge = EVENT_BADGE_STYLES[act.eventType] || EVENT_BADGE_STYLES.click;
                    return (
                      <div
                        key={`${act.eventType}-${act.target}`}
                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={`shrink-0 px-2 py-0.5 rounded-md border text-[10px] font-bold ${badge.cls}`}
                          >
                            {badge.label}
                          </span>
                          <span className="text-slate-800 font-medium truncate">
                            {act.target}
                          </span>
                        </div>
                        <span className="font-mono font-bold text-slate-600 shrink-0">
                          ×{act.count}
                        </span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-slate-400 py-4">
                  Click, resume, social, AI chat, and contact interactions will appear here.
                </p>
              )}
            </div>
          </div>

          {/* ── Deep-Dive Section: Visitor Journeys vs Live Activity Log ── */}
          <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-slate-50/70">
              <div className="inline-flex bg-slate-200/70 p-1 rounded-xl self-start">
                <button
                  type="button"
                  onClick={() => setSubView("visitors")}
                  className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                    subView === "visitors"
                      ? "bg-white text-indigo-700 shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <Users size={14} />
                  Visitors ({analytics.visitors.length})
                </button>
                <button
                  type="button"
                  onClick={() => setSubView("events")}
                  className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                    subView === "events"
                      ? "bg-white text-indigo-700 shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <Activity size={14} />
                  Live Activity Log ({analytics.recentEvents.length})
                </button>
              </div>

              {subView === "events" && (
                <div className="flex flex-wrap items-center gap-2">
                  {selectedVisitor && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-100 text-indigo-800 text-xs font-mono font-bold">
                      Visitor: {selectedVisitor}
                      <button
                        type="button"
                        onClick={() => setSelectedVisitor("")}
                        className="hover:text-rose-600"
                        aria-label="Clear visitor filter"
                      >
                        <X size={13} />
                      </button>
                    </span>
                  )}

                  <div className="relative">
                    <Filter
                      size={13}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                    />
                    <select
                      value={eventFilter}
                      onChange={(e) => setEventFilter(e.target.value)}
                      className="pl-8 pr-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 outline-none focus:border-indigo-400"
                    >
                      <option value="">All Actions</option>
                      <option value="page_view">Page Views</option>
                      <option value="section_view">Sections Read</option>
                      <option value="click">Clicks</option>
                      <option value="project_view">Project Views</option>
                      <option value="blog_read">Blog Reads</option>
                      <option value="resume_download">Resume Downloads</option>
                      <option value="social_click">Social Clicks</option>
                      <option value="chat_message">AI Chatbot Questions</option>
                      <option value="contact_submit">Contact Submissions</option>
                      <option value="theme_change">Theme / Palette Changes</option>
                      <option value="page_leave">Time Spent</option>
                    </select>
                  </div>

                  <div className="relative">
                    <Search
                      size={13}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                    />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search IP, city, page, action…"
                      className="pl-8 pr-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-800 outline-none focus:border-indigo-400 w-52 sm:w-64"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* ── TAB A: Unique Visitors Table / Cards ── */}
            {subView === "visitors" ? (
              analytics.visitors.length > 0 ? (
                <div className="divide-y divide-slate-100">
                  {analytics.visitors.map((v) => {
                    const hasCoords =
                      typeof v.lat === "number" && typeof v.lon === "number";
                    const mapOpen = openMapVisitorId === v.visitorId;
                    const locationLabel = formatDetailedLocation(v);
                    const visitsCount = v.visitsCount || 1;

                    return (
                      <div
                        key={v.visitorId}
                        className="p-4 sm:p-5 hover:bg-slate-50/80 transition-colors space-y-3"
                      >
                        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                          <div className="space-y-2 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded-lg bg-slate-900 text-white">
                                Visitor #{v.visitorNumber ?? 1}
                              </span>
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${
                                  v.isReturning
                                    ? "bg-amber-50 text-amber-800 border-amber-200"
                                    : "bg-emerald-50 text-emerald-700 border-emerald-200"
                                }`}
                              >
                                {v.isReturning
                                  ? `Returning · ${visitsCount} visits`
                                  : "1st Visit"}
                              </span>
                              <span className="text-xs font-semibold text-slate-800 flex items-center gap-1">
                                <span>{countryCodeToFlag(v.countryCode)}</span>
                                {locationLabel}
                              </span>
                              <span className="font-mono text-[11px] text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                                IP: {v.ip}
                              </span>
                              {v.isp && (
                                <span className="text-[11px] font-medium text-indigo-700 bg-indigo-50 border border-indigo-200/70 px-2 py-0.5 rounded-md">
                                  ISP: {v.isp}
                                </span>
                              )}
                              <span className="inline-flex items-center gap-1 text-[11px] text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md">
                                <DeviceIcon device={v.device} /> {v.device} · {v.browser} · {v.os}
                              </span>
                              {v.referrerSource && (
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-cyan-700 bg-cyan-50 border border-cyan-200/70 px-2 py-0.5 rounded-md">
                                  <ExternalLink size={10} /> {v.referrerSource}
                                </span>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                              <span className="text-slate-400 font-semibold">Pages:</span>
                              {v.pages.map((pg) => (
                                <span
                                  key={pg}
                                  className="font-mono px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-semibold"
                                >
                                  {pg}
                                </span>
                              ))}
                              {v.sections.length > 0 && (
                                <>
                                  <span className="text-slate-300 mx-1">|</span>
                                  <span className="text-slate-400 font-semibold">Sections:</span>
                                  <span className="text-slate-600 truncate max-w-md">
                                    {v.sections.join(", ")}
                                  </span>
                                </>
                              )}
                            </div>

                            <p className="text-xs text-slate-500">
                              <span className="font-semibold text-slate-700">Latest:</span>{" "}
                              {v.lastAction} &bull;{" "}
                              <span className="font-mono">{formatDhakaTime(v.lastSeen)}</span>{" "}
                              ({formatRelative(v.lastSeen)}) &bull;{" "}
                              <span className="font-mono text-[10px] text-slate-400">
                                ID: {v.visitorId}
                              </span>
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <div className="text-right font-mono text-[11px] text-slate-600 mr-1">
                              <p>
                                <strong className="text-slate-900">{v.pageViews}</strong> views ·{" "}
                                <strong className="text-slate-900">{v.actionsCount}</strong> actions
                              </p>
                              <p className="text-slate-400">
                                Stay: {formatDuration(v.totalDurationSec)}
                                {v.screen ? ` · ${v.screen}` : ""}
                              </p>
                            </div>
                            {hasCoords && (
                              <button
                                type="button"
                                onClick={() =>
                                  setOpenMapVisitorId(mapOpen ? "" : v.visitorId)
                                }
                                className={`inline-flex items-center gap-1 px-3 py-2 rounded-xl border text-xs font-bold transition-colors ${
                                  mapOpen
                                    ? "bg-emerald-600 text-white border-emerald-600"
                                    : "bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200"
                                }`}
                              >
                                <MapPin size={13} /> {mapOpen ? "Hide Map" : "Map"}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => inspectVisitor(v.visitorId)}
                              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-600 text-indigo-700 hover:text-white text-xs font-bold transition-colors"
                            >
                              Journey <ArrowUpRight size={13} />
                            </button>
                          </div>
                        </div>

                        {hasCoords && mapOpen && (
                          <div className="rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 space-y-0">
                            <div className="px-3.5 py-2 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                              <span className="font-semibold text-slate-700 flex items-center gap-1.5">
                                <MapPin size={12} className="text-rose-500" />
                                Approx. IP Location: {locationLabel} ({v.lat!.toFixed(4)}, {v.lon!.toFixed(4)})
                              </span>
                              <a
                                href={`https://www.google.com/maps?q=${v.lat},${v.lon}`}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 font-bold text-indigo-600 hover:underline"
                              >
                                Open in Google Maps <ExternalLink size={11} />
                              </a>
                            </div>
                            <iframe
                              title={`Map for Visitor #${v.visitorNumber ?? 1}`}
                              src={buildOsmEmbedUrl(v.lat!, v.lon!)}
                              className="w-full h-56 border-0"
                              loading="lazy"
                            />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="py-16 text-center space-y-2">
                  <Users size={32} className="mx-auto text-slate-300" />
                  <p className="text-sm font-semibold text-slate-600">
                    No visitors recorded in this time range yet.
                  </p>
                  <p className="text-xs text-slate-400">
                    Open your homepage in another tab and click around — it will appear here in real time!
                  </p>
                </div>
              )
            ) : (
              /* ── TAB B: Live Chronological Activity Log ── */
              analytics.recentEvents.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        <th className="py-3 px-4">Time (Dhaka)</th>
                        <th className="py-3 px-4">Visitor &amp; Location</th>
                        <th className="py-3 px-4">Page</th>
                        <th className="py-3 px-4">Action</th>
                        <th className="py-3 px-4">Details / What They Did</th>
                        <th className="py-3 px-4">Device / Source</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {analytics.recentEvents.map((ev, i) => {
                        const badge =
                          EVENT_BADGE_STYLES[ev.eventType] || EVENT_BADGE_STYLES.click;
                        return (
                          <tr
                            key={`${ev.visitorId}-${ev.createdAt}-${i}`}
                            className="hover:bg-slate-50/70 transition-colors"
                          >
                            <td className="py-3 px-4 whitespace-nowrap font-mono text-[11px] text-slate-600">
                              <div>{formatDhakaTime(ev.createdAt)}</div>
                              <div className="text-[10px] text-slate-400">
                                {formatRelative(ev.createdAt)}
                              </div>
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => setSelectedVisitor(ev.visitorId)}
                                className="font-mono text-[11px] font-bold text-indigo-700 hover:underline"
                                title="Filter by this visitor"
                              >
                                {ev.visitorId}
                              </button>
                              <div className="text-[11px] text-slate-600">
                                {countryCodeToFlag(ev.countryCode)} {ev.city}, {ev.country}
                              </div>
                              <div className="font-mono text-[10px] text-slate-400">
                                {ev.ip}
                              </div>
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap font-mono font-bold text-slate-800">
                              {ev.path}
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap">
                              <span
                                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[10px] font-bold ${badge.cls}`}
                              >
                                {ev.eventType === "chat_message" && <MessageSquare size={11} />}
                                {ev.eventType === "contact_submit" && <Mail size={11} />}
                                {ev.eventType === "resume_download" && <FileDown size={11} />}
                                {badge.label}
                              </span>
                            </td>
                            <td className="py-3 px-4 max-w-xs">
                              <div className="font-semibold text-slate-800 truncate" title={ev.target}>
                                {ev.target || "—"}
                              </div>
                              {ev.detail && (
                                <div
                                  className="text-[11px] text-slate-500 truncate"
                                  title={ev.detail}
                                >
                                  {ev.detail}
                                </div>
                              )}
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap text-[11px] text-slate-600">
                              <div className="flex items-center gap-1">
                                <DeviceIcon device={ev.device} />
                                {ev.browser} · {ev.os}
                              </div>
                              <div className="text-[10px] text-slate-400">
                                Source: {ev.referrerSource || "Direct"}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="py-16 text-center text-sm text-slate-500">
                  No activity events match the current filter.
                </div>
              )
            )}
          </div>

          {/* ── Maintenance Footer ─────────────────────────── */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-xs text-slate-500">
            <p>
              Logs auto-expire after 90 days in MongoDB to protect your free-tier storage.
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={clearing}
                onClick={() => handleClearLogs(false)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-600 font-semibold transition-colors disabled:opacity-50"
              >
                <Trash2 size={12} /> Clear &gt;30d
              </button>
              <button
                type="button"
                disabled={clearing}
                onClick={() => handleClearLogs(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-rose-200 hover:bg-rose-50 text-rose-600 font-semibold transition-colors disabled:opacity-50"
              >
                <Trash2 size={12} /> Clear All Logs
              </button>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
};

export default AdminAnalyticsPanel;
