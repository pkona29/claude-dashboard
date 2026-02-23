import fs from "fs";
import path from "path";
import { PROJECTS_DIR } from "@/lib/paths";
import { extractAssistantMessages } from "./jsonl-parser";
import { SessionStat, SessionIndexEntry } from "@/lib/types";

interface FullSessionEntry extends SessionIndexEntry {
  fullPath?: string;
  created?: string;
  modified?: string;
  gitBranch?: string;
  projectPath?: string;
  isSidechain?: boolean;
}

interface SessionsIndex {
  version: number;
  entries: FullSessionEntry[];
}

function slugToDisplayName(slug: string): string {
  const prefix = "-Users-pranay-personal-repos-";
  if (slug.startsWith(prefix)) {
    const name = slug.slice(prefix.length);
    return name.replace(/-/g, " ").trim() || slug;
  }
  const parts = slug.split("-").filter(Boolean);
  return parts[parts.length - 1] ?? slug;
}

export function getRecentSessions(limit = 50): SessionStat[] {
  const sessions: SessionStat[] = [];

  try {
    const slugs = fs.readdirSync(PROJECTS_DIR);
    for (const slug of slugs) {
      const projectPath = path.join(PROJECTS_DIR, slug);
      let stat: fs.Stats;
      try {
        stat = fs.statSync(projectPath);
      } catch {
        continue;
      }
      if (!stat.isDirectory()) continue;

      // Try sessions-index.json first (pre-indexed, has summary + firstPrompt)
      const indexPath = path.join(projectPath, "sessions-index.json");
      let entries: FullSessionEntry[] = [];
      try {
        const raw = JSON.parse(fs.readFileSync(indexPath, "utf-8")) as SessionsIndex;
        entries = raw.entries ?? [];
      } catch {
        // Fall back to scanning JSONL files
        const files = fs.readdirSync(projectPath).filter((f) => f.endsWith(".jsonl"));
        for (const file of files) {
          const basename = path.basename(file, ".jsonl");
          if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(basename)) {
            entries.push({ sessionId: basename });
          }
        }
      }

      for (const entry of entries) {
        const filePath =
          entry.fullPath ?? path.join(projectPath, `${entry.sessionId}.jsonl`);

        const msgs = extractAssistantMessages(filePath);

        const inputTokens = msgs.reduce((s, m) => s + m.inputTokens, 0);
        const outputTokens = msgs.reduce((s, m) => s + m.outputTokens, 0);
        // Use the last message's model as the session model
        const model = msgs.length > 0 ? (msgs[msgs.length - 1].model ?? null) : null;
        const startedAt =
          entry.created ??
          (msgs.length > 0 ? msgs[0].timestamp.toISOString() : null);
        const lastActive =
          entry.modified ??
          (msgs.length > 0 ? msgs[msgs.length - 1].timestamp.toISOString() : null);

        sessions.push({
          sessionId: entry.sessionId,
          projectSlug: slug,
          projectName: slugToDisplayName(slug),
          firstPrompt: entry.firstPrompt ?? null,
          summary: entry.summary ?? null,
          messageCount: entry.messageCount ?? msgs.length,
          inputTokens,
          outputTokens,
          model: model !== "unknown" ? model : null,
          startedAt,
          lastActive,
        });
      }
    }
  } catch {
    // Return what we have
  }

  // Sort by lastActive descending
  sessions.sort((a, b) => {
    if (!a.lastActive && !b.lastActive) return 0;
    if (!a.lastActive) return 1;
    if (!b.lastActive) return -1;
    return new Date(b.lastActive).getTime() - new Date(a.lastActive).getTime();
  });

  return sessions.slice(0, limit);
}
