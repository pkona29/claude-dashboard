import fs from "fs";
import path from "path";
import { PROJECTS_DIR } from "@/lib/paths";
import { extractAssistantMessages } from "./jsonl-parser";
import { UsagePeriods, PeriodUsage, AssistantMessage } from "@/lib/types";

const FIVE_HOURS_MS = 5 * 60 * 60 * 1000;
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

interface DashboardConfig {
  fiveHourTokenLimit?: number;
  weeklyTokenLimit?: number;
}

function readDashboardConfig(): DashboardConfig {
  const configPath = path.join(
    process.env.HOME ?? "",
    ".claude",
    "dashboard-config.json"
  );
  try {
    const content = fs.readFileSync(configPath, "utf-8");
    return JSON.parse(content);
  } catch {
    return {};
  }
}

function computePeriod(
  messages: AssistantMessage[],
  windowMs: number,
  now: number,
  tokenLimit: number | undefined
): PeriodUsage {
  const cutoff = now - windowMs;
  const inWindow = messages.filter((m) => m.timestamp.getTime() >= cutoff);

  if (inWindow.length === 0) {
    return {
      totalTokens: 0,
      breakdown: { input: 0, output: 0, cacheCreation: 0, cacheRead: 0 },
      messagesInWindow: 0,
      windowStart: null,
      msUntilReset: null,
      percentUsed: null,
      tokensRemaining: null,
    };
  }

  inWindow.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
  const oldest = inWindow[0];
  const msUntilReset = Math.max(
    0,
    oldest.timestamp.getTime() + windowMs - now
  );

  const breakdown = inWindow.reduce(
    (acc, m) => ({
      input: acc.input + m.inputTokens,
      output: acc.output + m.outputTokens,
      cacheCreation: acc.cacheCreation + m.cacheCreationTokens,
      cacheRead: acc.cacheRead + m.cacheReadTokens,
    }),
    { input: 0, output: 0, cacheCreation: 0, cacheRead: 0 }
  );

  const totalTokens =
    breakdown.input +
    breakdown.output +
    breakdown.cacheCreation +
    breakdown.cacheRead;

  const percentUsed =
    tokenLimit != null
      ? Math.min(100, (totalTokens / tokenLimit) * 100)
      : null;
  const tokensRemaining =
    tokenLimit != null ? Math.max(0, tokenLimit - totalTokens) : null;

  return {
    totalTokens,
    breakdown,
    messagesInWindow: inWindow.length,
    windowStart: oldest.timestamp.toISOString(),
    msUntilReset,
    percentUsed,
    tokensRemaining,
  };
}

function loadAllMessages(fileAgeCutoffMs: number): AssistantMessage[] {
  const allMessages: AssistantMessage[] = [];
  try {
    const slugs = fs.readdirSync(PROJECTS_DIR);
    for (const slug of slugs) {
      const projectPath = path.join(PROJECTS_DIR, slug);
      let stat: fs.Stats;
      try {
        stat = fs.statSync(projectPath);
      } catch {
        continue;
      }
      if (!stat.isDirectory()) continue;

      const files = fs
        .readdirSync(projectPath)
        .filter((f) => f.endsWith(".jsonl"));
      for (const file of files) {
        const filePath = path.join(projectPath, file);
        let fileStat: fs.Stats;
        try {
          fileStat = fs.statSync(filePath);
        } catch {
          continue;
        }
        if (fileStat.mtimeMs < fileAgeCutoffMs) continue;
        allMessages.push(...extractAssistantMessages(filePath));
      }
    }
  } catch {
    // filesystem unavailable
  }
  return allMessages;
}

export function computeUsagePeriods(): UsagePeriods {
  const now = Date.now();
  const config = readDashboardConfig();

  // Load all messages modified within the last 7 days + 1min buffer
  const fileAgeCutoff = now - SEVEN_DAYS_MS - 60_000;
  const allMessages = loadAllMessages(fileAgeCutoff);

  return {
    fiveHour: computePeriod(allMessages, FIVE_HOURS_MS, now, config.fiveHourTokenLimit),
    weekly: computePeriod(allMessages, SEVEN_DAYS_MS, now, config.weeklyTokenLimit),
  };
}
