import { TopBar } from "@/components/layout/TopBar";
import { RecentSessionsList } from "@/components/sessions/RecentSessionsList";
import type { SessionStat } from "@/lib/types";

const BASE = process.env.NEXT_PUBLIC_BASE_URL ?? "http://localhost:3000";

async function fetchSessions(): Promise<SessionStat[]> {
  try {
    const res = await fetch(`${BASE}/api/sessions`, { cache: "no-store" });
    if (!res.ok) return [];
    const json = await res.json();
    return json.sessions ?? [];
  } catch {
    return [];
  }
}

export default async function SessionsPage() {
  const sessions = await fetchSessions();

  return (
    <>
      <TopBar title="Sessions" />
      <main className="flex-1 overflow-y-auto p-6">
        <div className="max-w-4xl mx-auto space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-500">
              {sessions.length} recent session{sessions.length !== 1 ? "s" : ""}
            </p>
          </div>
          <RecentSessionsList sessions={sessions} />
        </div>
      </main>
    </>
  );
}
