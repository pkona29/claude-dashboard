import path from "path";
import os from "os";
import type { FSWatcher } from "chokidar";

const claudeDir = path.join(os.homedir(), ".claude");
const statsCachePath = path.join(claudeDir, "stats-cache.json");
const projectsGlob = path.join(claudeDir, "projects", "**", "*.jsonl");

type ChangeListener = () => void;

// Use global to survive Next.js hot-module reload in development
declare global {
  // eslint-disable-next-line no-var
  var __fsWatcher: FSWatcher | undefined;
  // eslint-disable-next-line no-var
  var __fsListeners: Set<ChangeListener> | undefined;
}

function getListeners(): Set<ChangeListener> {
  if (!global.__fsListeners) {
    global.__fsListeners = new Set();
  }
  return global.__fsListeners;
}

let watcherStarting = false;

async function startWatcher(): Promise<void> {
  if (global.__fsWatcher || watcherStarting) return;
  watcherStarting = true;
  try {
    const { watch } = await import("chokidar");
    const watcher = watch([statsCachePath, projectsGlob], {
      persistent: true,
      ignoreInitial: true,
    });
    watcher.on("change", () => {
      getListeners().forEach((fn) => {
        try {
          fn();
        } catch {
          // ignore listener errors
        }
      });
    });
    global.__fsWatcher = watcher;
  } finally {
    watcherStarting = false;
  }
}

/**
 * Register a callback to be invoked whenever a watched file changes.
 * Returns a cleanup function to unsubscribe.
 */
export function addChangeListener(fn: ChangeListener): () => void {
  const listeners = getListeners();
  listeners.add(fn);
  // Kick off watcher (non-blocking)
  startWatcher().catch(() => {/* silent – watcher is best-effort */});
  return () => {
    listeners.delete(fn);
  };
}
