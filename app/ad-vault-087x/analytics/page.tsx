"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Lock } from "lucide-react";
import { apiClient } from "@/services/apiClient";
import AdminAnalyticsPanel from "@/components/AdminAnalyticsPanel";

export default function PrivateAnalyticsPage() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);

  useEffect(() => {
    let tabUnlocked = false;
    try {
      tabUnlocked = window.sessionStorage.getItem("ad_studio_unlocked") === "1";
    } catch {
      tabUnlocked = false;
    }

    if (!tabUnlocked) {
      setIsAuthenticated(false);
      setIsCheckingAuth(false);
      return;
    }

    apiClient.checkAuth().then((ok) => {
      setIsAuthenticated(ok);
      setIsCheckingAuth(false);
    });
  }, []);

  if (isCheckingAuth) {
    return (
      <div className="min-h-[75vh] flex items-center justify-center">
        <div className="w-9 h-9 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-[75vh] flex items-center justify-center p-4">
        <div className="bg-white border border-slate-200 rounded-3xl p-8 max-w-md w-full text-center space-y-5 shadow-lg">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
            <Lock size={22} />
          </div>
          <div className="space-y-1.5">
            <h1 className="font-display text-xl font-bold text-slate-900">
              Admin Login Required
            </h1>
            <p className="text-xs text-slate-500">
              Please unlock your private admin workspace first to view live visitor analytics.
            </p>
          </div>
          <Link
            href="/ad-vault-087x"
            className="inline-flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-indigo-600 text-white font-bold text-xs hover:bg-indigo-700 transition-colors"
          >
            Go to Admin Login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-2 sm:px-4 py-4 md:py-8 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/ad-vault-087x"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors"
        >
          <ArrowLeft size={14} /> Back to Portfolio Studio
        </Link>
        <span className="font-mono text-[11px] text-slate-500">
          Private Analytics Console
        </span>
      </div>

      <div className="bg-white rounded-3xl p-5 sm:p-8 shadow-sm border border-slate-200">
        <AdminAnalyticsPanel />
      </div>
    </div>
  );
}
