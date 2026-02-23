"use client";

import { useSSE, type SSEStatus } from "./useSSE";

const STATUS_STYLES: Record<SSEStatus, string> = {
  connected: "bg-green-500",
  connecting: "bg-yellow-400 animate-pulse",
  disconnected: "bg-red-500",
};

const STATUS_LABELS: Record<SSEStatus, string> = {
  connected: "Live",
  connecting: "Connecting…",
  disconnected: "Disconnected",
};

export function LiveIndicator() {
  const { status } = useSSE();
  return (
    <div className="flex items-center gap-1.5">
      <span className={`inline-block h-2 w-2 rounded-full ${STATUS_STYLES[status]}`} />
      <span className="text-xs text-gray-500 dark:text-gray-400">{STATUS_LABELS[status]}</span>
    </div>
  );
}
