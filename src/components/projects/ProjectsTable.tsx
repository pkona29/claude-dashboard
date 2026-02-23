"use client";

import { useState } from "react";
import type { ProjectStat } from "@/lib/types";
import { modelShortName, modelColor } from "@/lib/chart-theme";

type SortKey = keyof Pick<
  ProjectStat,
  "displayName" | "sessions" | "messages" | "inputTokens" | "cacheHitPercent" | "lastActive"
>;

function fmtNum(n: number): string {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + "M";
  if (n >= 1_000) return (n / 1_000).toFixed(0) + "K";
  return String(n);
}

function fmtDate(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  const now = Date.now();
  const diff = now - d.getTime();
  const days = Math.floor(diff / 86_400_000);
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 30) return `${days}d ago`;
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

interface ProjectsTableProps {
  projects: ProjectStat[];
}

export function ProjectsTable({ projects }: ProjectsTableProps) {
  const [sortKey, setSortKey] = useState<SortKey>("inputTokens");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("desc");
    }
  };

  const sorted = [...projects].sort((a, b) => {
    const av = a[sortKey] ?? "";
    const bv = b[sortKey] ?? "";
    const cmp =
      typeof av === "number" && typeof bv === "number"
        ? av - bv
        : String(av).localeCompare(String(bv));
    return sortDir === "asc" ? cmp : -cmp;
  });

  const SortHeader = ({
    label,
    col,
    align = "right",
  }: {
    label: string;
    col: SortKey;
    align?: "left" | "right";
  }) => (
    <th
      onClick={() => handleSort(col)}
      className={`px-4 py-3 text-${align} text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer select-none hover:text-gray-700 dark:hover:text-gray-300 transition-colors`}
    >
      {label}
      {sortKey === col && (
        <span className="ml-1 text-blue-400">{sortDir === "asc" ? "↑" : "↓"}</span>
      )}
    </th>
  );

  return (
    <div className="rounded-lg bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="border-b border-gray-200 dark:border-gray-800 bg-gray-50/80 dark:bg-gray-950/50">
            <tr>
              <SortHeader label="Project" col="displayName" align="left" />
              <SortHeader label="Sessions" col="sessions" />
              <SortHeader label="Messages" col="messages" />
              <SortHeader label="Tokens" col="inputTokens" />
              <SortHeader label="Cache %" col="cacheHitPercent" />
              <SortHeader label="Last Active" col="lastActive" />
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Models
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-800/50">
            {sorted.map((p) => (
              <tr
                key={p.slug}
                className="hover:bg-gray-50 dark:hover:bg-gray-800/30 transition-colors"
              >
                <td className="px-4 py-3 text-gray-900 dark:text-gray-200 font-medium max-w-xs truncate">
                  {p.displayName}
                </td>
                <td className="px-4 py-3 text-right text-gray-600 dark:text-gray-400">
                  {fmtNum(p.sessions)}
                </td>
                <td className="px-4 py-3 text-right text-gray-600 dark:text-gray-400">
                  {fmtNum(p.messages)}
                </td>
                <td className="px-4 py-3 text-right text-gray-600 dark:text-gray-400">
                  {fmtNum(p.inputTokens + p.outputTokens)}
                </td>
                <td className="px-4 py-3 text-right">
                  <span
                    className={`font-medium ${
                      p.cacheHitPercent > 50
                        ? "text-green-600 dark:text-green-400"
                        : p.cacheHitPercent > 20
                        ? "text-yellow-600 dark:text-yellow-400"
                        : "text-gray-500 dark:text-gray-400"
                    }`}
                  >
                    {p.cacheHitPercent.toFixed(1)}%
                  </span>
                </td>
                <td className="px-4 py-3 text-right text-gray-500 text-xs">
                  {fmtDate(p.lastActive)}
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-1">
                    {p.models.slice(0, 3).map((m) => (
                      <span
                        key={m}
                        className="inline-block px-1.5 py-0.5 rounded text-[10px] font-medium"
                        style={{
                          backgroundColor: modelColor(m) + "33",
                          color: modelColor(m),
                          border: `1px solid ${modelColor(m)}55`,
                        }}
                      >
                        {modelShortName(m)}
                      </span>
                    ))}
                    {p.models.length > 3 && (
                      <span className="text-xs text-gray-400 dark:text-gray-600">
                        +{p.models.length - 3}
                      </span>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {sorted.length === 0 && (
          <div className="py-12 text-center text-gray-400 dark:text-gray-600">No projects found</div>
        )}
      </div>
    </div>
  );
}
