import type { SessionStat } from "@/lib/types";
import { modelShortName, modelColor } from "@/lib/chart-theme";

function fmtDate(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  const now = Date.now();
  const diff = now - d.getTime();
  const mins = Math.floor(diff / 60_000);
  const hours = Math.floor(mins / 60);
  const days = Math.floor(hours / 24);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days === 1) return "yesterday";
  if (days < 30) return `${days}d ago`;
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function fmtNum(n: number): string {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + "M";
  if (n >= 1_000) return (n / 1_000).toFixed(0) + "K";
  return String(n);
}

interface RecentSessionsListProps {
  sessions: SessionStat[];
}

export function RecentSessionsList({ sessions }: RecentSessionsListProps) {
  if (sessions.length === 0) {
    return (
      <div className="py-16 text-center text-gray-400 dark:text-gray-600">No sessions found</div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {sessions.map((s) => (
        <div
          key={s.sessionId}
          className="rounded-lg bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 p-4 hover:border-gray-300 dark:hover:border-gray-700 transition-colors"
        >
          {/* Header row */}
          <div className="flex items-start justify-between gap-3 mb-2">
            <div className="flex items-center gap-2 flex-wrap min-w-0">
              <span className="text-xs font-medium text-gray-500 shrink-0">
                {s.projectName}
              </span>
              {s.model && (
                <span
                  className="inline-block px-1.5 py-0.5 rounded text-[10px] font-medium shrink-0"
                  style={{
                    backgroundColor: modelColor(s.model) + "33",
                    color: modelColor(s.model),
                    border: `1px solid ${modelColor(s.model)}55`,
                  }}
                >
                  {modelShortName(s.model)}
                </span>
              )}
            </div>
            <span className="text-xs text-gray-400 dark:text-gray-600 shrink-0 whitespace-nowrap">
              {fmtDate(s.lastActive ?? s.startedAt)}
            </span>
          </div>

          {/* First prompt / summary */}
          {(s.summary ?? s.firstPrompt) && (
            <p className="text-sm text-gray-700 dark:text-gray-300 line-clamp-2 mb-3">
              {s.summary ?? s.firstPrompt}
            </p>
          )}

          {/* Stats row */}
          <div className="flex items-center gap-4 text-xs text-gray-500">
            <span>{s.messageCount} messages</span>
            <span>{fmtNum(s.inputTokens + s.outputTokens)} tokens</span>
            <span className="font-mono text-gray-300 dark:text-gray-700 truncate max-w-[120px]">
              #{s.sessionId.slice(0, 8)}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}
