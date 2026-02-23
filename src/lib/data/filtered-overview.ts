import fs from "fs";
import path from "path";
import { PROJECTS_DIR } from "@/lib/paths";
import { extractAssistantMessages } from "./jsonl-parser";
import type { OverviewStats, ModelUsage, DailyActivity } from "@/lib/types";

interface CacheEntry {
  data: OverviewStats;
  timestamp: number;
}

const cache = new Map<string, CacheEntry>();
const CACHE_TTL_MS = 30_000;

/**
 * Convert a UTC timestamp to a local calendar date string (YYYY-MM-DD).
 * tzOffsetMs = getTimezoneOffset() * 60_000  (i.e. UTC − local in ms)
 * local time = UTC − tzOffsetMs
 */
function toLocalDate(utcDate: Date, tzOffsetMs: number): string {
  const local = new Date(utcDate.getTime() - tzOffsetMs);
  const y = local.getUTCFullYear();
  const m = String(local.getUTCMonth() + 1).padStart(2, "0");
  const d = String(local.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getFilteredOverview(from: string, to: string, tzOffset = 0): OverviewStats {
  const key = `${from}|${to}|${tzOffset}`;
  const now = Date.now();
  const hit = cache.get(key);
  if (hit && now - hit.timestamp < CACHE_TTL_MS) return hit.data;

  // tzOffset = getTimezoneOffset() = UTC − local (minutes). e.g. IST = −330, PST = 480.
  const tzOffsetMs = tzOffset * 60 * 1000;
  // Shift UTC-midnight boundaries to local-midnight:
  const fromMs = new Date(from + "T00:00:00.000Z").getTime() + tzOffsetMs;
  const toMs   = new Date(to   + "T23:59:59.999Z").getTime() + tzOffsetMs;

  const modelMap = new Map<string, ModelUsage>();
  const hourCounts = new Array(24).fill(0);
  let totalMessages = 0;
  const allSessionIds = new Set<string>();

  // Per-day buckets built entirely from JSONL — accurate and timezone-aware,
  // no dependency on stats-cache dailyActivity.
  const dayBuckets = new Map<string, { messages: number; sessionIds: Set<string> }>();

  try {
    const slugs = fs.readdirSync(PROJECTS_DIR);
    for (const slug of slugs) {
      const projectPath = path.join(PROJECTS_DIR, slug);
      try {
        if (!fs.statSync(projectPath).isDirectory()) continue;
      } catch {
        continue;
      }

      const files = fs.readdirSync(projectPath).filter((f) => f.endsWith(".jsonl"));
      for (const file of files) {
        const filePath = path.join(projectPath, file);
        const msgs = extractAssistantMessages(filePath);
        const basename = path.basename(file, ".jsonl");
        const isSession =
          /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(basename);

        for (const msg of msgs) {
          const ts = msg.timestamp.getTime();
          if (ts < fromMs || ts > toMs) continue;

          totalMessages++;
          // Store in local-time hour so ActivityHeatmap can use the array directly
          const localMs = msg.timestamp.getTime() - tzOffsetMs;
          hourCounts[Math.floor(((localMs % 86_400_000) + 86_400_000) % 86_400_000 / 3_600_000)] += 1;

          if (isSession) allSessionIds.add(basename);

          // Bucket by local calendar date
          const localDate = toLocalDate(msg.timestamp, tzOffsetMs);
          let bucket = dayBuckets.get(localDate);
          if (!bucket) {
            bucket = { messages: 0, sessionIds: new Set() };
            dayBuckets.set(localDate, bucket);
          }
          bucket.messages++;
          if (isSession) bucket.sessionIds.add(basename);

          const existing = modelMap.get(msg.model);
          if (existing) {
            existing.inputTokens += msg.inputTokens;
            existing.outputTokens += msg.outputTokens;
            existing.cacheCreationTokens += msg.cacheCreationTokens;
            existing.cacheReadTokens += msg.cacheReadTokens;
            existing.messages += 1;
          } else {
            modelMap.set(msg.model, {
              model: msg.model,
              inputTokens: msg.inputTokens,
              outputTokens: msg.outputTokens,
              cacheCreationTokens: msg.cacheCreationTokens,
              cacheReadTokens: msg.cacheReadTokens,
              messages: 1,
            });
          }
        }
      }
    }
  } catch {
    // Return partial data on filesystem errors
  }

  const dailyActivity: DailyActivity[] = Array.from(dayBuckets.entries())
    .map(([date, bucket]) => ({
      date,
      messages: bucket.messages,
      sessions: bucket.sessionIds.size,
      toolUses: 0, // not available in assistant JSONL entries
    }))
    .sort((a, b) => a.date.localeCompare(b.date));

  const modelUsage = Array.from(modelMap.values());
  const totalInputTokens = modelUsage.reduce((s, m) => s + m.inputTokens, 0);
  const totalOutputTokens = modelUsage.reduce((s, m) => s + m.outputTokens, 0);
  const totalCacheCreationTokens = modelUsage.reduce((s, m) => s + m.cacheCreationTokens, 0);
  const totalCacheReadTokens = modelUsage.reduce((s, m) => s + m.cacheReadTokens, 0);
  const totalContextTokens = totalInputTokens + totalCacheReadTokens;
  const cacheHitPercent =
    totalContextTokens > 0 ? (totalCacheReadTokens / totalContextTokens) * 100 : 0;

  const result: OverviewStats = {
    totalSessions: allSessionIds.size,
    totalMessages,
    totalContextTokens,
    cacheHitPercent,
    totalInputTokens,
    totalOutputTokens,
    totalCacheCreationTokens,
    totalCacheReadTokens,
    dailyActivity,
    modelUsage,
    hourCounts,
  };

  cache.set(key, { data: result, timestamp: now });
  return result;
}
