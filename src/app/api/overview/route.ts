import { NextResponse } from "next/server";
import { readStatsCache } from "@/lib/data/stats-cache";
import { getFilteredOverview } from "@/lib/data/filtered-overview";
import { OverviewStats } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const from = searchParams.get("from"); // YYYY-MM-DD
  const to = searchParams.get("to");     // YYYY-MM-DD

  if (from && to) {
    const tz = parseInt(searchParams.get("tz") ?? "0", 10);
    return NextResponse.json(getFilteredOverview(from, to, tz));
  }

  // Fast path: use pre-aggregated stats-cache.json
  const cache = readStatsCache();
  const totalContextTokens = cache.totalInputTokens + cache.totalCacheReadTokens;
  const cacheHitPercent =
    totalContextTokens > 0 ? (cache.totalCacheReadTokens / totalContextTokens) * 100 : 0;

  const stats: OverviewStats = {
    totalSessions: cache.totalSessions,
    totalMessages: cache.totalMessages,
    totalContextTokens,
    cacheHitPercent,
    totalInputTokens: cache.totalInputTokens,
    totalOutputTokens: cache.totalOutputTokens,
    totalCacheCreationTokens: cache.totalCacheCreationTokens,
    totalCacheReadTokens: cache.totalCacheReadTokens,
    dailyActivity: cache.dailyActivity,
    modelUsage: cache.modelUsage,
    hourCounts: cache.hourCounts,
  };

  return NextResponse.json(stats);
}
