"use client";

import { useState, useEffect } from "react";

export interface DateRange {
  from: string; // YYYY-MM-DD
  to: string;   // YYYY-MM-DD
}

type Preset = "today" | "yesterday" | "7d" | "30d" | "90d" | "custom" | "all";

function toYMD(d: Date): string {
  // Use local calendar date, not UTC, so presets are correct in every timezone
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function presetToRange(preset: Preset): DateRange | null {
  const today = new Date();
  const todayStr = toYMD(today);
  switch (preset) {
    case "today":
      return { from: todayStr, to: todayStr };
    case "yesterday": {
      const d = new Date(today);
      d.setDate(d.getDate() - 1);
      const s = toYMD(d);
      return { from: s, to: s };
    }
    case "7d": {
      const d = new Date(today);
      d.setDate(d.getDate() - 6);
      return { from: toYMD(d), to: todayStr };
    }
    case "30d": {
      const d = new Date(today);
      d.setDate(d.getDate() - 29);
      return { from: toYMD(d), to: todayStr };
    }
    case "90d": {
      const d = new Date(today);
      d.setDate(d.getDate() - 89);
      return { from: toYMD(d), to: todayStr };
    }
    default:
      return null; // "all" and "custom"
  }
}

const PRESETS: { key: Preset; label: string }[] = [
  { key: "today",     label: "Today" },
  { key: "yesterday", label: "Yesterday" },
  { key: "7d",        label: "7 days" },
  { key: "30d",       label: "30 days" },
  { key: "90d",       label: "90 days" },
  { key: "custom",    label: "Custom" },
  { key: "all",       label: "All time" },
];

interface DateFilterProps {
  onChange: (range: DateRange | null) => void;
}

export function DateFilter({ onChange }: DateFilterProps) {
  const [active, setActive] = useState<Preset>("today");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");

  // Fire today's range on mount so the page defaults to today's data
  useEffect(() => {
    onChange(presetToRange("today"));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function select(preset: Preset) {
    setActive(preset);
    if (preset === "custom") return; // wait for Apply
    onChange(presetToRange(preset));
  }

  function applyCustom() {
    if (customFrom && customTo && customFrom <= customTo) {
      onChange({ from: customFrom, to: customTo });
    }
  }

  const btnBase =
    "px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap";
  const btnActive = "bg-blue-600 text-white";
  const btnIdle =
    "bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700";
  const inputCls =
    "px-2 py-1.5 text-xs rounded-md border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 focus:outline-none focus:ring-1 focus:ring-blue-500";

  return (
    <div className="flex flex-wrap items-center gap-2">
      {PRESETS.map(({ key, label }) => (
        <button
          key={key}
          onClick={() => select(key)}
          className={`${btnBase} ${active === key ? btnActive : btnIdle}`}
        >
          {label}
        </button>
      ))}

      {active === "custom" && (
        <div className="flex items-center gap-2 ml-1">
          <input
            type="date"
            value={customFrom}
            max={customTo || toYMD(new Date())}
            onChange={(e) => setCustomFrom(e.target.value)}
            className={inputCls}
          />
          <span className="text-xs text-gray-400">–</span>
          <input
            type="date"
            value={customTo}
            min={customFrom}
            max={toYMD(new Date())}
            onChange={(e) => setCustomTo(e.target.value)}
            className={inputCls}
          />
          <button
            onClick={applyCustom}
            disabled={!customFrom || !customTo || customFrom > customTo}
            className={`${btnBase} bg-blue-600 text-white disabled:opacity-40 disabled:cursor-not-allowed`}
          >
            Apply
          </button>
        </div>
      )}
    </div>
  );
}
