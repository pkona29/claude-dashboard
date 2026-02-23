"use client";

import { useState, useEffect, useCallback } from "react";
import { TopBar } from "@/components/layout/TopBar";
import { StatsGrid } from "@/components/overview/StatsGrid";
import { DailyActivityChart } from "@/components/overview/DailyActivityChart";
import { TokenModelDonut } from "@/components/overview/TokenModelDonut";
import { ActivityHeatmap } from "@/components/overview/ActivityHeatmap";
import { CacheEfficiencyBar } from "@/components/overview/CacheEfficiencyBar";
import { SessionWindowGauge } from "@/components/window/SessionWindowGauge";
import { DateFilter, DateRange } from "@/components/shared/DateFilter";
import type { OverviewStats, UsagePeriods } from "@/lib/types";

const EMPTY_OVERVIEW: OverviewStats = {
  totalSessions: 0,
  totalMessages: 0,
  totalContextTokens: 0,
  cacheHitPercent: 0,
  totalInputTokens: 0,
  totalOutputTokens: 0,
  totalCacheCreationTokens: 0,
  totalCacheReadTokens: 0,
  dailyActivity: [],
  modelUsage: [],
  hourCounts: new Array(24).fill(0),
};

const EMPTY_PERIOD = {
  totalTokens: 0,
  breakdown: { input: 0, output: 0, cacheCreation: 0, cacheRead: 0 },
  messagesInWindow: 0,
  windowStart: null,
  msUntilReset: null,
  percentUsed: null,
  tokensRemaining: null,
};

const EMPTY_WINDOW: UsagePeriods = {
  fiveHour: EMPTY_PERIOD,
  weekly: EMPTY_PERIOD,
};

function formatRange(range: DateRange | null): string {
  if (!range) return "All time";
  const fmt = new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  // Use noon local time to avoid any DST edge-cases shifting the date
  const from = new Date(range.from + "T12:00:00");
  const to   = new Date(range.to   + "T12:00:00");
  if (range.from === range.to) return fmt.format(from);
  return `${fmt.format(from)} – ${fmt.format(to)}`;
}

export default function OverviewPage() {
  const [dateRange, setDateRange] = useState<DateRange | null>(null);
  const [stats, setStats] = useState<OverviewStats>(EMPTY_OVERVIEW);
  const [windowData, setWindowData] = useState<UsagePeriods>(EMPTY_WINDOW);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback((range: DateRange | null) => {
    setLoading(true);
    // Include the browser's UTC offset so the server can align day boundaries correctly.
    // getTimezoneOffset() returns (UTC − local) in minutes, e.g. IST = -330, PST = 480.
    const tz = new Date().getTimezoneOffset();
    const qs = range ? `?from=${range.from}&to=${range.to}&tz=${tz}` : "";
    fetch(`/api/overview${qs}`)
      .then((r) => (r.ok ? r.json() : EMPTY_OVERVIEW))
      .then(setStats)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    fetchData(dateRange);
  }, [dateRange, fetchData]);

  // Window data is independent of date range — fetch once on mount.
  // SessionWindowGauge then manages its own 60 s auto-refresh.
  useEffect(() => {
    fetch("/api/window")
      .then((r) => (r.ok ? r.json() : EMPTY_WINDOW))
      .then(setWindowData)
      .catch(() => {});
  }, []);

  return (
    <>
      <TopBar title="Overview" />

      {/* Window usage — independent of date filter */}
      <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-950">
        <SessionWindowGauge initial={windowData} />
      </div>

      {/* Date filter bar */}
      <div className="px-6 py-3 border-b border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-950 flex items-center gap-4">
        <span className="text-xs text-gray-500 dark:text-gray-500 shrink-0">Filter:</span>
        <DateFilter onChange={setDateRange} />
        <span className="ml-auto text-xs font-medium text-gray-500 dark:text-gray-400 shrink-0">
          {formatRange(dateRange)}
        </span>
      </div>

      <main
        className={`flex-1 overflow-y-auto p-6 transition-opacity duration-150 ${
          loading ? "opacity-50 pointer-events-none" : "opacity-100"
        }`}
      >
        <div className="max-w-7xl mx-auto space-y-6">
          {/* Stats row */}
          <StatsGrid stats={stats} />

          {/* Charts row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <DailyActivityChart data={stats.dailyActivity} />
            <TokenModelDonut modelUsage={stats.modelUsage} />
          </div>

          {/* Bottom row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <ActivityHeatmap hourCounts={stats.hourCounts} />
            <CacheEfficiencyBar modelUsage={stats.modelUsage} />
          </div>
        </div>
      </main>
    </>
  );
}
