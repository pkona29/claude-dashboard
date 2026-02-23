"use client";

import { useEffect, useState } from "react";
import type { UsagePeriods, PeriodUsage } from "@/lib/types";

function fmtCountdown(ms: number): string {
  if (ms <= 0) return "00:00:00";
  const totalSec = Math.floor(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return [h, m, s].map((v) => String(v).padStart(2, "0")).join(":");
}

function fmtTokens(n: number): string {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(2) + "M";
  if (n >= 1_000) return (n / 1_000).toFixed(1) + "K";
  return n.toLocaleString();
}

// ─── Calibrate token limit form ───────────────────────────────────────────────

interface CalibrationFormProps {
  windowKey: "fiveHour" | "weekly";
  currentTokens: number;
  onCalibrated: (limit: number) => void;
}

function CalibrationForm({ windowKey, currentTokens, onCalibrated }: CalibrationFormProps) {
  const [pctInput, setPctInput] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pct = parseFloat(pctInput);
  const preview = pct > 0 && pct <= 100 ? Math.round(currentTokens / (pct / 100)) : null;

  async function handleSave() {
    if (!preview) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/calibrate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ window: windowKey, currentTokens, appPercent: pct }),
      });
      if (!res.ok) {
        const j = await res.json();
        setError(j.error ?? "Failed to save");
      } else {
        const j = await res.json();
        onCalibrated(j.estimatedLimit);
      }
    } catch {
      setError("Network error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="rounded-md bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 p-3 space-y-2">
      <p className="text-xs text-blue-700 dark:text-blue-300 font-medium">Calibrate from Claude app</p>
      <p className="text-xs text-blue-600 dark:text-blue-400">
        Open Claude app → Settings → Usage. Enter the % shown for this window.
      </p>
      <div className="flex items-center gap-2">
        <input
          type="number"
          min="0.1"
          max="100"
          step="0.1"
          placeholder="e.g. 7"
          value={pctInput}
          onChange={(e) => setPctInput(e.target.value)}
          className="w-20 rounded border border-blue-300 dark:border-blue-700 bg-white dark:bg-gray-900 px-2 py-1 text-xs text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-1 focus:ring-blue-400"
        />
        <span className="text-xs text-blue-600 dark:text-blue-400">% used</span>
        {preview && (
          <span className="text-xs text-blue-500 dark:text-blue-400">→ limit ≈ {fmtTokens(preview)}</span>
        )}
      </div>
      {error && <p className="text-xs text-red-500">{error}</p>}
      <button
        onClick={handleSave}
        disabled={!preview || saving}
        className="text-xs rounded bg-blue-500 hover:bg-blue-600 disabled:opacity-40 text-white px-3 py-1 transition-colors"
      >
        {saving ? "Saving…" : "Save limit"}
      </button>
    </div>
  );
}

// ─── Set reset time form ──────────────────────────────────────────────────────

interface ResetTimeFormProps {
  onSet: (ms: number) => void;
}

function ResetTimeForm({ onSet }: ResetTimeFormProps) {
  const [hours, setHours] = useState("");
  const [mins, setMins] = useState("");

  const h = Math.max(0, parseInt(hours || "0", 10));
  const m = Math.max(0, parseInt(mins  || "0", 10));
  const totalMs = (h * 3600 + m * 60) * 1000;
  const valid = totalMs > 0 && h <= 5 && m <= 59;

  return (
    <div className="rounded-md bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 p-3 space-y-2">
      <p className="text-xs text-amber-700 dark:text-amber-300 font-medium">Set reset time</p>
      <p className="text-xs text-amber-600 dark:text-amber-400">
        Open Claude app → Settings → Usage. Enter the remaining reset time shown there.
      </p>
      <div className="flex items-center gap-2">
        <input
          type="number"
          min="0"
          max="5"
          placeholder="h"
          value={hours}
          onChange={(e) => setHours(e.target.value)}
          className="w-14 rounded border border-amber-300 dark:border-amber-700 bg-white dark:bg-gray-900 px-2 py-1 text-xs text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-1 focus:ring-amber-400 text-center"
        />
        <span className="text-xs text-amber-600 dark:text-amber-400">h</span>
        <input
          type="number"
          min="0"
          max="59"
          placeholder="mm"
          value={mins}
          onChange={(e) => setMins(e.target.value)}
          className="w-14 rounded border border-amber-300 dark:border-amber-700 bg-white dark:bg-gray-900 px-2 py-1 text-xs text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-1 focus:ring-amber-400 text-center"
        />
        <span className="text-xs text-amber-600 dark:text-amber-400">min</span>
        <button
          onClick={() => valid && onSet(totalMs)}
          disabled={!valid}
          className="text-xs rounded bg-amber-500 hover:bg-amber-600 disabled:opacity-40 text-white px-3 py-1 transition-colors"
        >
          Apply
        </button>
      </div>
    </div>
  );
}

// ─── PeriodCard ───────────────────────────────────────────────────────────────

interface PeriodCardProps {
  title: string;
  windowKey: "fiveHour" | "weekly";
  period: PeriodUsage;
  onRefresh: () => void;
}

function PeriodCard({ title, windowKey, period, onRefresh }: PeriodCardProps) {
  const [msLeft, setMsLeft] = useState<number | null>(period.msUntilReset);
  const [localPercent, setLocalPercent] = useState<number | null>(period.percentUsed);
  const [localRemaining, setLocalRemaining] = useState<number | null>(period.tokensRemaining);
  const [showCalibrate, setShowCalibrate] = useState(false);
  const [showSetTime, setShowSetTime] = useState(false);
  // Track whether the user has manually overridden the reset time so auto-refresh
  // doesn't stomp over their custom value.
  const [userSetTime, setUserSetTime] = useState(false);

  // Tick countdown
  const isActive = msLeft !== null && msLeft > 0;
  useEffect(() => {
    if (!isActive) return;
    const timer = setInterval(() => {
      setMsLeft((prev) => {
        if (prev === null) return null;
        const next = prev - 1000;
        return next > 0 ? next : 0;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [isActive]);

  // Sync countdown from parent only when msUntilReset changes AND the user hasn't
  // manually pinned the timer.  Keeping this separate from the percent/remaining
  // sync means that a calibration save (which only changes percentUsed /
  // tokensRemaining in the server response) can never accidentally reset the timer.
  // Use a 30 s threshold: if the server value is within 30 s of the client countdown,
  // trust the client (smooth countdown).  Only jump if the window start has shifted
  // significantly (new activity, window reset, etc.).
  useEffect(() => {
    if (userSetTime) return;
    const serverMs = period.msUntilReset;
    setMsLeft((prev) => {
      if (serverMs === null) return null;
      if (prev === null) return serverMs;
      return Math.abs(serverMs - prev) > 30_000 ? serverMs : prev;
    });
  }, [period.msUntilReset, userSetTime]);

  // Sync calibration-derived data independently — never touches msLeft.
  useEffect(() => {
    setLocalPercent(period.percentUsed);
    setLocalRemaining(period.tokensRemaining);
  }, [period.percentUsed, period.tokensRemaining]);

  function handleCalibrated(limit: number) {
    const pct = (period.totalTokens / limit) * 100;
    setLocalPercent(Math.min(100, pct));
    setLocalRemaining(Math.max(0, limit - period.totalTokens));
    setShowCalibrate(false);
  }

  function handleSetTime(ms: number) {
    setMsLeft(ms);
    setUserSetTime(true);
    setShowSetTime(false);
  }

  const { breakdown, totalTokens, messagesInWindow } = period;
  const pct = localPercent ?? 0;
  const barColor = pct > 80 ? "bg-red-500" : pct > 60 ? "bg-amber-400" : "bg-blue-500";
  const hasLimit = localPercent !== null;

  return (
    <div className="flex-1 rounded-lg bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 p-4 flex flex-col gap-3 min-w-0">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-300 shrink-0">{title}</h2>
        <div className="flex items-center gap-2 min-w-0">
          {msLeft !== null ? (
            <span className="font-mono text-xs text-blue-500 dark:text-blue-400 shrink-0">
              reset in {fmtCountdown(msLeft)}
            </span>
          ) : (
            <span className="text-xs text-gray-400 dark:text-gray-600">no activity</span>
          )}
          {/* Manual refresh */}
          <button
            onClick={onRefresh}
            title="Refresh from disk"
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors shrink-0"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
              <path d="M21 3v5h-5" />
              <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />
              <path d="M8 16H3v5" />
            </svg>
          </button>
        </div>
      </div>

      {/* Progress bar */}
      {hasLimit && (
        <div>
          <div className="flex justify-between text-xs text-gray-500 mb-1">
            <span>{pct.toFixed(1)}% used</span>
            {localRemaining !== null && (
              <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                {fmtTokens(localRemaining)} remaining
              </span>
            )}
          </div>
          <div className="h-1.5 w-full rounded-full bg-gray-200 dark:bg-gray-700">
            <div
              className={`h-1.5 rounded-full transition-all ${barColor}`}
              style={{ width: `${Math.min(100, pct)}%` }}
            />
          </div>
        </div>
      )}

      {/* Token breakdown */}
      <div className="text-xs space-y-1">
        <div className="flex justify-between text-gray-500 dark:text-gray-400">
          <span>Input</span>
          <span className="font-mono">{fmtTokens(breakdown.input)}</span>
        </div>
        <div className="flex justify-between text-gray-500 dark:text-gray-400">
          <span>Output</span>
          <span className="font-mono">{fmtTokens(breakdown.output)}</span>
        </div>
        <div className="flex justify-between text-gray-500 dark:text-gray-400">
          <span>Cache write</span>
          <span className="font-mono">{fmtTokens(breakdown.cacheCreation)}</span>
        </div>
        <div className="flex justify-between text-gray-500 dark:text-gray-400">
          <span>Cache read</span>
          <span className="font-mono">{fmtTokens(breakdown.cacheRead)}</span>
        </div>
        <div className="flex justify-between border-t border-gray-200 dark:border-gray-700 pt-1 text-gray-700 dark:text-gray-300 font-medium">
          <span>Total</span>
          <span className="font-mono">{fmtTokens(totalTokens)}</span>
        </div>
      </div>

      {/* Action row */}
      <div className="flex items-center gap-3 flex-wrap">
        <span className="text-xs text-gray-400 dark:text-gray-600 mr-auto">
          {messagesInWindow} {messagesInWindow === 1 ? "message" : "messages"}
        </span>
        <button
          onClick={() => { setShowSetTime((v) => !v); setShowCalibrate(false); }}
          className="text-xs text-amber-500 hover:text-amber-600 dark:text-amber-400 dark:hover:text-amber-300 underline-offset-2 hover:underline transition-colors"
        >
          {showSetTime ? "Cancel" : "Set time"}
        </button>
        {totalTokens > 0 && (
          <button
            onClick={() => { setShowCalibrate((v) => !v); setShowSetTime(false); }}
            className="text-xs text-blue-500 hover:text-blue-600 dark:text-blue-400 dark:hover:text-blue-300 underline-offset-2 hover:underline transition-colors"
          >
            {showCalibrate ? "Cancel" : hasLimit ? "Re-calibrate" : "Set limit"}
          </button>
        )}
      </div>

      {showSetTime && <ResetTimeForm onSet={handleSetTime} />}
      {showCalibrate && (
        <CalibrationForm
          windowKey={windowKey}
          currentTokens={totalTokens}
          onCalibrated={handleCalibrated}
        />
      )}
    </div>
  );
}

// ─── SessionWindowGauge (owns data + polling) ─────────────────────────────────

interface SessionWindowGaugeProps {
  initial: UsagePeriods;
}

export function SessionWindowGauge({ initial }: SessionWindowGaugeProps) {
  const [data, setData] = useState<UsagePeriods>(initial);

  // Sync if parent re-fetches (e.g. date filter change)
  useEffect(() => { setData(initial); }, [initial]);

  async function refresh() {
    try {
      const res = await fetch("/api/window");
      if (res.ok) setData(await res.json());
    } catch { /* ignore */ }
  }

  // Auto-refresh every 60 s so the window stays accurate as new messages arrive
  useEffect(() => {
    const id = setInterval(refresh, 60_000);
    return () => clearInterval(id);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="flex gap-4">
      <PeriodCard title="5-Hour Window" windowKey="fiveHour" period={data.fiveHour} onRefresh={refresh} />
      <PeriodCard title="Weekly Window"  windowKey="weekly"   period={data.weekly}   onRefresh={refresh} />
    </div>
  );
}
