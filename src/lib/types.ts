// ─── Raw JSONL entry shapes ───────────────────────────────────────────────────

export interface RawUsage {
  input_tokens: number;
  output_tokens: number;
  cache_creation_input_tokens?: number;
  cache_read_input_tokens?: number;
}

export interface RawAssistantMessage {
  type: "assistant";
  requestId: string;
  timestamp: string; // ISO 8601
  message: {
    model?: string;
    usage: RawUsage;
  };
}

export interface RawSummaryMessage {
  type: "summary";
  requestId?: string;
  timestamp?: string;
  summary?: string;
  leafUuid?: string;
}

export type RawJsonlEntry = RawAssistantMessage | RawSummaryMessage | { type: string; [key: string]: unknown };

// ─── stats-cache.json ────────────────────────────────────────────────────────

export interface DailyActivity {
  date: string; // "YYYY-MM-DD"
  messages: number;
  sessions: number;
  toolUses: number;
}

export interface ModelUsage {
  model: string;
  inputTokens: number;
  outputTokens: number;
  cacheCreationTokens: number;
  cacheReadTokens: number;
  messages: number;
}

export interface StatsCache {
  totalSessions: number;
  totalMessages: number;
  totalInputTokens: number;
  totalOutputTokens: number;
  totalCacheCreationTokens: number;
  totalCacheReadTokens: number;
  dailyActivity: DailyActivity[];
  modelUsage: ModelUsage[];
  hourCounts: number[]; // 24-element array indexed by hour
}

// ─── API response types ───────────────────────────────────────────────────────

export interface OverviewStats {
  totalSessions: number;
  totalMessages: number;
  totalContextTokens: number; // input + cache_read
  cacheHitPercent: number;
  totalInputTokens: number;
  totalOutputTokens: number;
  totalCacheCreationTokens: number;
  totalCacheReadTokens: number;
  dailyActivity: DailyActivity[];
  modelUsage: ModelUsage[];
  hourCounts: number[];
}

export interface TokenBreakdown {
  input: number;
  output: number;
  cacheCreation: number;
  cacheRead: number;
}

export interface PeriodUsage {
  totalTokens: number;
  breakdown: TokenBreakdown;
  messagesInWindow: number;
  windowStart: string | null;    // ISO — oldest message in window
  msUntilReset: number | null;   // null if no messages in window
  percentUsed: number | null;    // null if no limit configured
  tokensRemaining: number | null; // null if no limit configured
}

export interface UsagePeriods {
  fiveHour: PeriodUsage;
  weekly: PeriodUsage;
}

export interface ProjectStat {
  slug: string;
  displayName: string;
  sessions: number;
  messages: number;
  inputTokens: number;
  outputTokens: number;
  cacheCreationTokens: number;
  cacheReadTokens: number;
  cacheHitPercent: number;
  lastActive: string | null; // ISO timestamp
  models: string[];
}

export interface SessionStat {
  sessionId: string;
  projectSlug: string;
  projectName: string;
  firstPrompt: string | null;
  summary: string | null;
  messageCount: number;
  inputTokens: number;
  outputTokens: number;
  model: string | null;
  startedAt: string | null; // ISO timestamp
  lastActive: string | null; // ISO timestamp
}

// ─── sessions-index.json ─────────────────────────────────────────────────────

export interface SessionIndexEntry {
  sessionId: string;
  firstPrompt?: string;
  summary?: string;
  messageCount?: number;
  timestamp?: string;
}

// ─── Parsed / aggregated ─────────────────────────────────────────────────────

export interface AssistantMessage {
  requestId: string;
  timestamp: Date;
  model: string;
  inputTokens: number;
  outputTokens: number;
  cacheCreationTokens: number;
  cacheReadTokens: number;
}

// ─── SSE event payloads ───────────────────────────────────────────────────────

export type SSEEventType = "overview" | "window" | "ping";

export interface SSEEvent {
  type: SSEEventType;
  data?: OverviewStats | UsagePeriods | null;
}
