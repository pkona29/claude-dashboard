import os from "os";
import path from "path";

export const CLAUDE_DIR = path.join(os.homedir(), ".claude");
export const STATS_CACHE_PATH = path.join(CLAUDE_DIR, "stats-cache.json");
export const PROJECTS_DIR = path.join(CLAUDE_DIR, "projects");
export const HISTORY_PATH = path.join(CLAUDE_DIR, "history.jsonl");

export function projectDir(slug: string): string {
  return path.join(PROJECTS_DIR, slug);
}

export function sessionsIndexPath(slug: string): string {
  return path.join(PROJECTS_DIR, slug, "sessions-index.json");
}
