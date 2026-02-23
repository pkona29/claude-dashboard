"use client";

import { useState, useEffect } from "react";

interface ActivityHeatmapProps {
  hourCounts: number[]; // 24-element array indexed by LOCAL hour
}

function intensityClass(value: number, max: number): string {
  if (value === 0 || max === 0) return "bg-gray-200 dark:bg-gray-800";
  const ratio = value / max;
  if (ratio < 0.15) return "bg-blue-200 dark:bg-blue-900/50";
  if (ratio < 0.35) return "bg-blue-400 dark:bg-blue-800";
  if (ratio < 0.55) return "bg-blue-500 dark:bg-blue-600";
  if (ratio < 0.75) return "bg-blue-600 dark:bg-blue-500";
  return "bg-blue-700 dark:bg-blue-400";
}

/** Build locale-aware 12h/24h labels for hours 0-23. */
function buildLabels(): string[] {
  return Array.from({ length: 24 }, (_, i) => {
    const d = new Date(2000, 0, 1, i, 0, 0);
    return new Intl.DateTimeFormat(undefined, { hour: "numeric" }).format(d);
  });
}

// Fallback labels (SSR / before hydration) — plain 24h
const FALLBACK_LABELS = Array.from({ length: 24 }, (_, i) =>
  String(i).padStart(2, "0")
);

export function ActivityHeatmap({ hourCounts }: ActivityHeatmapProps) {
  // hourCounts are already in local time from the server; no UTC shift needed.
  const [labels, setLabels] = useState<string[]>(FALLBACK_LABELS);

  useEffect(() => {
    setLabels(buildLabels());
  }, []);

  const max = Math.max(...hourCounts, 1);

  return (
    <div className="rounded-lg bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 p-5">
      <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-4">Activity by Hour</h2>
      <div className="flex gap-1 flex-wrap">
        {hourCounts.map((count, hour) => (
          <div
            key={hour}
            title={`${labels[hour]}: ${count} messages`}
            className={`relative group h-10 flex-1 min-w-[28px] rounded cursor-default transition-opacity ${intensityClass(
              count,
              max
            )}`}
          >
            <div className="absolute bottom-0 left-0 right-0 text-center pb-0.5">
              <span className="text-[10px] text-gray-500 dark:text-gray-500 select-none">
                {hour % 6 === 0 ? labels[hour] : ""}
              </span>
            </div>
            {/* Tooltip */}
            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:block z-10 whitespace-nowrap rounded bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 px-2 py-1 text-xs text-gray-700 dark:text-gray-200 shadow-sm pointer-events-none">
              {labels[hour]}: {count}
            </div>
          </div>
        ))}
      </div>
      <div className="flex justify-between mt-2 text-xs text-gray-400 dark:text-gray-600">
        <span>Low</span>
        <span>High</span>
      </div>
    </div>
  );
}
