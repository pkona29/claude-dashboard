"use client";

import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import type { ModelUsage } from "@/lib/types";
import { modelColor, modelShortName } from "@/lib/chart-theme";
import { useTheme } from "@/components/shared/ThemeProvider";

interface TokenModelDonutProps {
  modelUsage: ModelUsage[];
}

function fmtTokens(n: number): string {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + "M";
  if (n >= 1_000) return (n / 1_000).toFixed(0) + "K";
  return String(n);
}

// Render a percentage label inside each slice (hide slices < 5%)
function renderCustomLabel(props: {
  cx?: number;
  cy?: number;
  midAngle?: number;
  innerRadius?: number;
  outerRadius?: number;
  percent?: number;
}) {
  const { cx = 0, cy = 0, midAngle = 0, innerRadius = 0, outerRadius = 0, percent = 0 } = props;
  if (percent < 0.05) return null;
  const RADIAN = Math.PI / 180;
  const r = innerRadius + (outerRadius - innerRadius) * 0.55;
  const x = cx + r * Math.cos(-midAngle * RADIAN);
  const y = cy + r * Math.sin(-midAngle * RADIAN);
  return (
    <text
      x={x}
      y={y}
      fill="white"
      textAnchor="middle"
      dominantBaseline="central"
      fontSize={11}
      fontWeight="700"
    >
      {`${(percent * 100).toFixed(0)}%`}
    </text>
  );
}

export function TokenModelDonut({ modelUsage }: TokenModelDonutProps) {
  const { theme } = useTheme();

  const isDark = theme === "dark";
  const CHART = {
    tooltipBg: isDark ? "#111827" : "#FFFFFF",
    tooltipBorder: isDark ? "#374151" : "#E5E7EB",
    tooltipText: isDark ? "#E5E7EB" : "#111827",
    legend: isDark ? "#9CA3AF" : "#6B7280",
    legendPct: isDark ? "#D1D5DB" : "#374151",
  };

  const data = modelUsage
    .map((m) => ({
      name: modelShortName(m.model),
      model: m.model,
      value: m.inputTokens + m.outputTokens + m.cacheCreationTokens + m.cacheReadTokens,
    }))
    .filter((d) => d.value > 0)
    .sort((a, b) => b.value - a.value);

  const total = data.reduce((s, d) => s + d.value, 0);

  return (
    <div className="rounded-lg bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 p-5">
      <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-4">Tokens by Model</h2>
      <ResponsiveContainer width="100%" height={220}>
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius={55}
            outerRadius={85}
            paddingAngle={2}
            dataKey="value"
            labelLine={false}
            label={renderCustomLabel}
          >
            {data.map((entry) => (
              <Cell key={entry.model} fill={modelColor(entry.model)} />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{
              background: CHART.tooltipBg,
              border: `1px solid ${CHART.tooltipBorder}`,
              borderRadius: 6,
              color: CHART.tooltipText,
              fontSize: 12,
            }}
            formatter={(value: number | undefined) => {
              const v = value ?? 0;
              const pct = total > 0 ? ((v / total) * 100).toFixed(1) : "0";
              return [`${fmtTokens(v)} (${pct}%)`, "Tokens"];
            }}
          />
          <Legend
            wrapperStyle={{ fontSize: 12 }}
            formatter={(value, entry: { payload?: { value?: number } }) => {
              const v = entry?.payload?.value ?? 0;
              const pct = total > 0 ? ((v / total) * 100).toFixed(1) : "0";
              return (
                <span>
                  <span style={{ color: CHART.legend }}>{value}</span>
                  <span style={{ color: CHART.legendPct, marginLeft: 4 }}>
                    {pct}%
                  </span>
                </span>
              );
            }}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
