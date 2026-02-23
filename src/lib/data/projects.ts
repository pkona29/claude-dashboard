import fs from "fs";
import path from "path";
import { PROJECTS_DIR } from "@/lib/paths";
import { extractAssistantMessages } from "./jsonl-parser";
import { ProjectStat } from "@/lib/types";

interface CacheEntry {
  data: ProjectStat[];
  timestamp: number;
}

let cache: CacheEntry | null = null;
const CACHE_TTL_MS = 30_000;

// Decode slug like -Users-pranay-personal-repos-[name] to display name
function slugToDisplayName(slug: string): string {
  const prefix = "-Users-pranay-personal-repos-";
  if (slug.startsWith(prefix)) {
    const name = slug.slice(prefix.length);
    return name.replace(/-/g, " ").trim() || slug;
  }
  // Fallback: use last hyphen-segment
  const parts = slug.split("-").filter(Boolean);
  return parts[parts.length - 1] ?? slug;
}

export function getProjects(): ProjectStat[] {
  const now = Date.now();
  if (cache && now - cache.timestamp < CACHE_TTL_MS) {
    return cache.data;
  }

  const projects: ProjectStat[] = [];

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

      const files = fs.readdirSync(projectPath).filter((f) => f.endsWith(".jsonl"));

      let messages = 0;
      let inputTokens = 0;
      let outputTokens = 0;
      let cacheCreationTokens = 0;
      let cacheReadTokens = 0;
      let lastActive: Date | null = null;
      const modelsSet = new Set<string>();
      const sessionIds = new Set<string>();

      for (const file of files) {
        const filePath = path.join(projectPath, file);
        const extracted = extractAssistantMessages(filePath);

        for (const msg of extracted) {
          messages++;
          inputTokens += msg.inputTokens;
          outputTokens += msg.outputTokens;
          cacheCreationTokens += msg.cacheCreationTokens;
          cacheReadTokens += msg.cacheReadTokens;
          if (!lastActive || msg.timestamp > lastActive) {
            lastActive = msg.timestamp;
          }
          if (msg.model && msg.model !== "unknown") modelsSet.add(msg.model);
        }

        // Each UUID.jsonl corresponds to one session
        const basename = path.basename(file, ".jsonl");
        if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(basename)) {
          sessionIds.add(basename);
        }
      }

      const totalContext = inputTokens + cacheReadTokens;
      const cacheHitPercent = totalContext > 0 ? (cacheReadTokens / totalContext) * 100 : 0;

      projects.push({
        slug,
        displayName: slugToDisplayName(slug),
        sessions: sessionIds.size,
        messages,
        inputTokens,
        outputTokens,
        cacheCreationTokens,
        cacheReadTokens,
        cacheHitPercent,
        lastActive: lastActive ? lastActive.toISOString() : null,
        models: Array.from(modelsSet),
      });
    }
  } catch {
    // Return what we have if filesystem is unavailable
  }

  // Sort by lastActive descending (most recently active first)
  projects.sort((a, b) => {
    if (!a.lastActive && !b.lastActive) return 0;
    if (!a.lastActive) return 1;
    if (!b.lastActive) return -1;
    return new Date(b.lastActive).getTime() - new Date(a.lastActive).getTime();
  });

  cache = { data: projects, timestamp: now };
  return projects;
}
