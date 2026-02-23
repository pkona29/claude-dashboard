"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import type { DailyActivity } from "@/lib/types";
import { useTheme } from "@/components/shared/ThemeProvider";

interface DailyActivityChartProps {
  data: DailyActivity[];
}

export function DailyActivityChart({ data }: DailyActivityChartProps) {
  const { theme } = useTheme();

  const isDark = theme === "dark";
  const CHART = {
    grid: isDark ? "#374151" : "#E5E7EB",
    tick: "#6B7280",
    tooltipBg: isDark ? "#111827" : "#FFFFFF",
    tooltipBorder: isDark ? "#374151" : "#E5E7EB",
    tooltipText: isDark ? "#E5E7EB" : "#111827",
    legend: isDark ? "#9CA3AF" : "#6B7280",
  };

  const chartData = data.map((d) => ({
    date: d.date.slice(5), // MM-DD
    messages: d.messages,
    sessions: d.sessions,
    toolUses: d.toolUses,
  }));

  return (
    <div className="rounded-lg bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 p-5">
      <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-4">Daily Activity</h2>
      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={chartData} margin={{ top: 4, right: 4, left: -16, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={CHART.grid} vertical={false} />
          <XAxis
            dataKey="date"
            tick={{ fill: CHART.tick, fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            interval="preserveStartEnd"
          />
          <YAxis
            tick={{ fill: CHART.tick, fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            contentStyle={{
              background: CHART.tooltipBg,
              border: `1px solid ${CHART.tooltipBorder}`,
              borderRadius: 6,
              color: CHART.tooltipText,
              fontSize: 12,
            }}
          />
          <Legend wrapperStyle={{ fontSize: 12, color: CHART.legend }} />
          <Bar dataKey="messages" fill="#3B82F6" name="Messages" radius={[2, 2, 0, 0]} />
          <Bar dataKey="sessions" fill="#10B981" name="Sessions" radius={[2, 2, 0, 0]} />
          <Bar dataKey="toolUses" fill="#F59E0B" name="Tool Uses" radius={[2, 2, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
