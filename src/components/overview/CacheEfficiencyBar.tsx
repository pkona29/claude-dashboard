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
import type { ModelUsage } from "@/lib/types";
import { modelShortName } from "@/lib/chart-theme";
import { useTheme } from "@/components/shared/ThemeProvider";

interface CacheEfficiencyBarProps {
  modelUsage: ModelUsage[];
}

function fmtK(n: number): string {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + "M";
  if (n >= 1_000) return (n / 1_000).toFixed(0) + "K";
  return String(n);
}

export function CacheEfficiencyBar({ modelUsage }: CacheEfficiencyBarProps) {
  const { theme } = useTheme();

  const isDark = theme === "dark";
  const CHART = {
    grid: isDark ? "#374151" : "#E5E7EB",
    tickX: "#6B7280",
    tickY: isDark ? "#9CA3AF" : "#6B7280",
    tooltipBg: isDark ? "#111827" : "#FFFFFF",
    tooltipBorder: isDark ? "#374151" : "#E5E7EB",
    tooltipText: isDark ? "#E5E7EB" : "#111827",
    legend: isDark ? "#9CA3AF" : "#6B7280",
  };

  const data = modelUsage
    .filter(
      (m) =>
        m.inputTokens + m.cacheCreationTokens + m.cacheReadTokens > 0
    )
    .map((m) => ({
      name: modelShortName(m.model),
      "Fresh Input": m.inputTokens,
      "Cache Created": m.cacheCreationTokens,
      "Cache Read": m.cacheReadTokens,
    }))
    .sort(
      (a, b) =>
        b["Fresh Input"] +
        b["Cache Created"] +
        b["Cache Read"] -
        (a["Fresh Input"] + a["Cache Created"] + a["Cache Read"])
    );

  return (
    <div className="rounded-lg bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 p-5">
      <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-4">Cache Efficiency by Model</h2>
      <ResponsiveContainer width="100%" height={220}>
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 4, right: 16, left: 60, bottom: 0 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke={CHART.grid} horizontal={false} />
          <XAxis
            type="number"
            tick={{ fill: CHART.tickX, fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            tickFormatter={fmtK}
          />
          <YAxis
            type="category"
            dataKey="name"
            tick={{ fill: CHART.tickY, fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            width={55}
          />
          <Tooltip
            contentStyle={{
              background: CHART.tooltipBg,
              border: `1px solid ${CHART.tooltipBorder}`,
              borderRadius: 6,
              color: CHART.tooltipText,
              fontSize: 12,
            }}
            formatter={(value: number | undefined, name: string | undefined) => [fmtK(value ?? 0), name ?? ""]}
          />
          <Legend wrapperStyle={{ fontSize: 12, color: CHART.legend }} />
          <Bar dataKey="Fresh Input" stackId="a" fill="#3B82F6" />
          <Bar dataKey="Cache Created" stackId="a" fill="#F59E0B" />
          <Bar dataKey="Cache Read" stackId="a" fill="#10B981" radius={[0, 2, 2, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
