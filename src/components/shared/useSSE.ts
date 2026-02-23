"use client";

import { useEffect, useRef, useState } from "react";
import type { OverviewStats, UsagePeriods } from "@/lib/types";

export type SSEStatus = "connecting" | "connected" | "disconnected";

export interface SSEState {
  status: SSEStatus;
  overview: OverviewStats | null;
  window: UsagePeriods | null;
}

const RECONNECT_DELAY = 5_000; // 5 seconds

export function useSSE(): SSEState {
  const [status, setStatus] = useState<SSEStatus>("connecting");
  const [overview, setOverview] = useState<OverviewStats | null>(null);
  const [window_, setWindow] = useState<UsagePeriods | null>(null);
  const esRef = useRef<EventSource | null>(null);
  const reconnectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let mounted = true;

    function connect() {
      if (!mounted) return;
      setStatus("connecting");

      const es = new EventSource("/api/stream");
      esRef.current = es;

      es.addEventListener("ping", () => {
        if (mounted) setStatus("connected");
      });

      es.addEventListener("overview", (e: MessageEvent) => {
        if (!mounted) return;
        try {
          setOverview(JSON.parse(e.data) as OverviewStats);
          setStatus("connected");
        } catch {
          // ignore parse errors
        }
      });

      es.addEventListener("window", (e: MessageEvent) => {
        if (!mounted) return;
        try {
          setWindow(JSON.parse(e.data) as UsagePeriods);
        } catch {
          // ignore parse errors
        }
      });

      es.onerror = () => {
        if (!mounted) return;
        setStatus("disconnected");
        es.close();
        esRef.current = null;
        // Auto-reconnect after 5s
        reconnectTimer.current = setTimeout(() => {
          if (mounted) connect();
        }, RECONNECT_DELAY);
      };
    }

    connect();

    return () => {
      mounted = false;
      esRef.current?.close();
      esRef.current = null;
      if (reconnectTimer.current) clearTimeout(reconnectTimer.current);
    };
  }, []);

  return { status, overview, window: window_ };
}
