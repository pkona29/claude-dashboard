import fs from "fs";
import { STATS_CACHE_PATH } from "@/lib/paths";
import { StatsCache, ModelUsage, DailyActivity } from "@/lib/types";

interface RawModelEntry {
  inputTokens: number;
  outputTokens: number;
  cacheCreationInputTokens: number;
  cacheReadInputTokens: number;
}

interface RawDailyActivity {
  date: string;
  messageCount: number;
  sessionCount: number;
  toolCallCount: number;
}

interface RawStatsCache {
  totalSessions?: number;
  totalMessages?: number;
  hourCounts?: Record<string, number>;
  modelUsage?: Record<string, RawModelEntry>;
  dailyActivity?: RawDailyActivity[];
  dailyModelTokens?: Array<{ date: string; tokensByModel: Record<string, number> }>;
}

const EMPTY: StatsCache = {
  totalSessions: 0,
  totalMessages: 0,
  totalInputTokens: 0,
  totalOutputTokens: 0,
  totalCacheCreationTokens: 0,
  totalCacheReadTokens: 0,
  dailyActivity: [],
  modelUsage: [],
  hourCounts: new Array(24).fill(0),
};

export function readStatsCache(): StatsCache {
  let raw: RawStatsCache;
  try {
    const content = fs.readFileSync(STATS_CACHE_PATH, "utf-8");
    raw = JSON.parse(content);
  } catch {
    return EMPTY;
  }

  // Convert hourCounts dict {"0": n, ...} to 24-element array
  const hourCounts = new Array(24).fill(0);
  for (const [h, count] of Object.entries(raw.hourCounts ?? {})) {
    const idx = parseInt(h, 10);
    if (idx >= 0 && idx < 24) hourCounts[idx] = count;
  }

  // Convert modelUsage dict to ModelUsage[]
  const modelUsage: ModelUsage[] = Object.entries(raw.modelUsage ?? {}).map(
    ([model, data]) => ({
      model,
      inputTokens: data.inputTokens ?? 0,
      outputTokens: data.outputTokens ?? 0,
      cacheCreationTokens: data.cacheCreationInputTokens ?? 0,
      cacheReadTokens: data.cacheReadInputTokens ?? 0,
      messages: 0,
    })
  );

  const totalInputTokens = modelUsage.reduce((s, m) => s + m.inputTokens, 0);
  const totalOutputTokens = modelUsage.reduce((s, m) => s + m.outputTokens, 0);
  const totalCacheCreationTokens = modelUsage.reduce((s, m) => s + m.cacheCreationTokens, 0);
  const totalCacheReadTokens = modelUsage.reduce((s, m) => s + m.cacheReadTokens, 0);

  // Build dailyActivity from the dailyActivity field (field names differ from our internal type)
  const dailyActivity: DailyActivity[] = (raw.dailyActivity ?? []).map((day) => ({
    date: day.date,
    messages: day.messageCount ?? 0,
    sessions: day.sessionCount ?? 0,
    toolUses: day.toolCallCount ?? 0,
  }));

  return {
    totalSessions: raw.totalSessions ?? 0,
    totalMessages: raw.totalMessages ?? 0,
    totalInputTokens,
    totalOutputTokens,
    totalCacheCreationTokens,
    totalCacheReadTokens,
    dailyActivity,
    modelUsage,
    hourCounts,
  };
}
