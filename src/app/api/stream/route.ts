import { addChangeListener } from "@/lib/fs-watcher";

export const dynamic = "force-dynamic";

function getBaseUrl(): string {
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return process.env.NEXT_PUBLIC_BASE_URL ?? "http://localhost:3000";
}

export async function GET() {
  const encoder = new TextEncoder();

  let removeListener: (() => void) | null = null;
  let heartbeat: ReturnType<typeof setInterval> | null = null;
  let debounceTimer: ReturnType<typeof setTimeout> | null = null;

  const stream = new ReadableStream({
    start(controller) {
      const send = (event: string, data: unknown) => {
        try {
          controller.enqueue(
            encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
          );
        } catch {
          // controller already closed
        }
      };

      // Send initial ping to confirm connection
      send("ping", {});

      const pushFreshData = async () => {
        const base = getBaseUrl();
        const [overview, window] = await Promise.allSettled([
          fetch(`${base}/api/overview`, { cache: "no-store" }).then((r) =>
            r.ok ? r.json() : null
          ),
          fetch(`${base}/api/window`, { cache: "no-store" }).then((r) =>
            r.ok ? r.json() : null
          ),
        ]);
        if (overview.status === "fulfilled" && overview.value) {
          send("overview", overview.value);
        }
        if (window.status === "fulfilled" && window.value) {
          send("window", window.value);
        }
      };

      // Debounced file-change handler
      const handleChange = () => {
        if (debounceTimer) clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
          pushFreshData().catch(() => {/* silent */});
        }, 500);
      };

      removeListener = addChangeListener(handleChange);

      // Heartbeat every 10s
      heartbeat = setInterval(() => send("ping", {}), 10_000);
    },

    cancel() {
      removeListener?.();
      if (heartbeat) clearInterval(heartbeat);
      if (debounceTimer) clearTimeout(debounceTimer);
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
