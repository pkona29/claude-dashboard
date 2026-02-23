import type { OverviewStats } from "@/lib/types";

function fmtNum(n: number): string {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + "M";
  if (n >= 1_000) return (n / 1_000).toFixed(1) + "K";
  return n.toLocaleString();
}

interface StatCardProps {
  label: string;
  value: string;
  sub?: string;
  accent?: "default" | "blue" | "violet" | "emerald" | "amber";
}

function StatCard({ label, value, sub, accent = "default" }: StatCardProps) {
  const accentBar: Record<string, string> = {
    default: "bg-gray-300 dark:bg-gray-700",
    blue: "bg-blue-500",
    violet: "bg-violet-500",
    emerald: "bg-emerald-500",
    amber: "bg-amber-400",
  };
  return (
    <div className="rounded-lg bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 p-5 flex flex-col gap-2">
      <div className={`h-0.5 w-8 rounded-full ${accentBar[accent]}`} />
      <p className="text-xs font-medium text-gray-500 uppercase tracking-widest">{label}</p>
      <p className="text-3xl font-bold text-gray-900 dark:text-gray-100">{value}</p>
      {sub && <p className="text-xs text-gray-500">{sub}</p>}
    </div>
  );
}

interface StatsGridProps {
  stats: OverviewStats;
}

export function StatsGrid({ stats }: StatsGridProps) {
  const { totalSessions, totalMessages, totalContextTokens, cacheHitPercent } = stats;

  return (
    <div className="space-y-4">
      {/* Row 1: session / message / context / cache */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="Total Sessions"
          value={fmtNum(totalSessions)}
        />
        <StatCard
          label="Total Messages"
          value={fmtNum(totalMessages)}
          sub={`${(totalMessages / Math.max(totalSessions, 1)).toFixed(1)} per session`}
        />
        <StatCard
          label="Context Tokens"
          value={fmtNum(totalContextTokens)}
          sub="input + cache read"
        />
        <StatCard
          label="Cache Hit Rate"
          value={`${cacheHitPercent.toFixed(1)}%`}
          sub="cache read / total input"
        />
      </div>

      {/* Row 2: token breakdown */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="Input Tokens"
          value={fmtNum(stats.totalInputTokens)}
          sub="fresh prompt tokens"
          accent="blue"
        />
        <StatCard
          label="Output Tokens"
          value={fmtNum(stats.totalOutputTokens)}
          sub="generated tokens"
          accent="violet"
        />
        <StatCard
          label="Cache Write"
          value={fmtNum(stats.totalCacheCreationTokens)}
          sub="cache creation tokens"
          accent="amber"
        />
        <StatCard
          label="Cache Read"
          value={fmtNum(stats.totalCacheReadTokens)}
          sub="cache read tokens"
          accent="emerald"
        />
      </div>
    </div>
  );
}
