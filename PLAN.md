# Claude Usage Dashboard — Implementation Plan

## Context
Build a personal web dashboard at `/Users/pranay/personal_repos/claude-dashboard` to monitor Claude Code usage. The app reads local files from `~/.claude/` — no Anthropic API calls needed. It shows usage by session, project, token, model, cache efficiency, activity patterns, and a real-time 5-hour usage-window gauge with countdown.

**Why Next.js 14 (App Router) + TypeScript + Tailwind + Recharts:**
- API routes run on Node.js and read local files directly via `fs` — no separate backend
- SSR provides instant first-load without client-fetch flicker
- Recharts is the most stable, well-documented React chart library
- Tailwind is industry standard for rapid UI without custom CSS
- shadcn/ui provides accessible pre-built card/badge/table primitives

---

## Data Sources

| Source | Purpose | Notes |
|---|---|---|
| `~/.claude/stats-cache.json` | Aggregated totals: daily activity, model usage, hourCounts | Fast; read for overview, charts |
| `~/.claude/projects/[slug]/*.jsonl` | Per-message token data; timestamps for 5h window | CRITICAL: each `requestId` appears ~3x per streaming event — must de-duplicate |
| `~/.claude/projects/[slug]/sessions-index.json` | Session metadata: firstPrompt, summary, messageCount | Pre-indexed by Claude Code |
| `~/.claude/history.jsonl` | Command history with timestamps | Secondary source |

---

## Directory Structure

```
claude-dashboard/
├── CLAUDE.md                          (updated)
├── PLAN.md                            (this file)
├── package.json
├── tsconfig.json
├── tailwind.config.ts
├── next.config.ts
├── components.json                    (shadcn/ui config)
│
└── src/
    ├── app/
    │   ├── layout.tsx                 (Sidebar + TopBar shell)
    │   ├── page.tsx                   (Overview — server component)
    │   ├── globals.css
    │   ├── projects/page.tsx
    │   ├── sessions/page.tsx
    │   └── api/
    │       ├── overview/route.ts      (GET — reads stats-cache.json)
    │       ├── projects/route.ts      (GET — scans all project JSONLs)
    │       ├── sessions/route.ts      (GET — recent sessions list)
    │       ├── window/route.ts        (GET — 5h rolling window)
    │       └── stream/route.ts        (GET — SSE: file change events)
    │
    ├── components/
    │   ├── layout/Sidebar.tsx
    │   ├── layout/TopBar.tsx
    │   ├── shared/LiveIndicator.tsx   (SSE connection dot)
    │   ├── shared/useSSE.ts           (EventSource hook)
    │   ├── overview/
    │   │   ├── StatsGrid.tsx          (4-up stat cards)
    │   │   ├── DailyActivityChart.tsx (Recharts BarChart)
    │   │   ├── TokenModelDonut.tsx    (Recharts PieChart)
    │   │   ├── ActivityHeatmap.tsx    (hour-of-day heatmap)
    │   │   └── CacheEfficiencyBar.tsx (stacked bar)
    │   ├── window/SessionWindowGauge.tsx (RadialBarChart + countdown)
    │   ├── projects/ProjectsTable.tsx
    │   └── sessions/RecentSessionsList.tsx
    │
    └── lib/
        ├── types.ts                   (all shared TS interfaces)
        ├── paths.ts                   (resolve ~/.claude/* paths)
        ├── fs-watcher.ts              (singleton chokidar watcher)
        ├── chart-theme.ts             (model → color mapping)
        └── data/
            ├── stats-cache.ts         (read + parse stats-cache.json)
            ├── jsonl-parser.ts        (JSONL parsing + requestId dedup + token sum)
            ├── window.ts              (5h rolling window computation)
            ├── projects.ts            (per-project aggregation)
            └── sessions.ts            (recent sessions list)
```

---

## Key Algorithms

### JSONL De-duplication
Claude Code writes the same `requestId` ~3x per streaming response. In `jsonl-parser.ts`, `extractAssistantMessages()` uses a `Set<string>` to skip duplicate `requestId` entries before summing tokens.

### 5-Hour Rolling Window (`lib/data/window.ts`)
1. Collect all deduplicated assistant messages from JSONL files with `mtime > (now - 5h - 1min)` (skip old files for performance)
2. Filter to messages where `timestamp >= now - 5h`
3. `windowStart` = timestamp of the oldest in-window message
4. `msUntilReset` = `windowStart + 5h - now`
5. Client-side `setInterval` decrements the countdown every second without re-fetching
6. `percentUsed` = `messagesInWindow / MESSAGE_LIMIT * 100` (Claude Pro: 45 msg/5h) — **NOT token-based**

### Project Aggregation (`lib/data/projects.ts`)
- Directory listing of `~/.claude/projects/`
- Slug format `-Users-pranay-personal-repos-[name]` → decode to display name
- Sum tokens across all `.jsonl` files per project directory
- 30-second in-memory cache to avoid full scan on every page render

---

## API Routes

| Route | Method | Returns | Data Source |
|---|---|---|---|
| `/api/overview` | GET | `OverviewStats` | stats-cache.json only |
| `/api/projects` | GET | `{ projects: ProjectStat[] }` | All project JSONLs |
| `/api/sessions` | GET | `{ sessions: SessionStat[] }` | sessions-index.json + JSONL |
| `/api/window` | GET | `WindowUsage` | Recently-modified JSONLs |
| `/api/stream` | GET (SSE) | `event: overview/window/ping` | chokidar + above |

All routes: `export const dynamic = "force-dynamic"` (no static caching).

---

## Dashboard Pages

### Overview (`/`)
- **StatsGrid**: 4 cards — Total Sessions, Total Messages, Total Tokens (context), Cache Hit %
- **SessionWindowGauge**: Circular gauge showing % of 5h window used + live countdown to reset
- **DailyActivityChart**: Bar chart — messages / sessions / tool calls per day (7/30/all toggle)
- **TokenModelDonut**: Donut chart — token distribution by model
- **ActivityHeatmap**: Grid — hour-of-day activity from `hourCounts`
- **CacheEfficiencyBar**: Stacked bar — fresh input / cache-created / cache-read breakdown per model

### Projects (`/projects`)
- **ProjectsTable**: Sortable table — Project, Sessions, Messages, Tokens, Cache %, Last Active, Models

### Sessions (`/sessions`)
- **RecentSessionsList**: Cards — project name, first prompt, duration, message count, model badge, git branch

---

## Real-time Updates (SSE)
- `fs-watcher.ts`: singleton `chokidar.watch()` on `stats-cache.json` + `projects/**/*.jsonl`
- `api/stream/route.ts`: ReadableStream + chokidar `change` event → debounced 500ms → push `overview` + `window` events
- `useSSE.ts` hook: `EventSource("/api/stream")` → state updates for `overview` and `window`
- Heartbeat ping every 10s to keep connection alive
- Auto-reconnect after 5s on disconnect

---

## Bootstrap Commands

```bash
# 1. Init Next.js project (run from /Users/pranay/personal_repos/claude-dashboard)
npx create-next-app@14 . --typescript --tailwind --app --src-dir --import-alias "@/*"

# 2. Install additional deps
npm install recharts chokidar clsx tailwind-merge

# 3. Init shadcn/ui (choose: Default style, Zinc, CSS variables yes)
npx shadcn-ui@latest init
npx shadcn-ui@latest add card badge table

# 4. Run dev server
npm run dev   # http://localhost:3000
```

---

## CLAUDE.md Updates

Add:
- Tech stack and run commands
- Architecture overview (layer boundaries)
- Key design decisions (requestId dedup, rolling window logic, dynamic routes)
- Data source locations
- Reference to PLAN.md for full implementation plan

---

## Implementation Order

0. **`PLAN.md`** in repo root — Write this plan document into the repo for reference ✅
0a. **Bootstrap** — `create-next-app@14` + install recharts, chokidar, clsx, tailwind-merge ✅
1. **`src/lib/types.ts`** — Define all interfaces first (everything depends on this) ✅
2. **`src/lib/paths.ts`** — Path helpers ✅
3. **`src/lib/data/jsonl-parser.ts`** — Core parser with dedup (critical foundation) ✅
4. **`src/lib/data/stats-cache.ts`** — Fast stats reader ✅
5. **`src/lib/data/window.ts`** — 5h window algorithm ✅
6. **`src/lib/data/projects.ts`** and **`sessions.ts`** ✅
7. **API routes** — overview → window → projects → sessions → stream ✅
8. **`src/lib/fs-watcher.ts`** + **`useSSE.ts`** ✅
9. **UI components** — StatsGrid → Charts → Gauge → Tables → Layout ✅

---

## Bug Fixes Applied

### BUG-1: Daily Activity Always Zero (Fixed)
- **Root cause**: `stats-cache.ts` was reading `dailyModelTokens` and hardcoding `messages/sessions/toolUses = 0` instead of reading `dailyActivity[].messageCount/sessionCount/toolCallCount` from `stats-cache.json`
- **Fix**: Added `RawDailyActivity` interface; map `raw.dailyActivity` → `DailyActivity[]` with correct field names

### BUG-2: 5-Hour Window Gauge Mismatch (Fixed)
- **Root cause**: `window.ts` computed `percentUsed = tokensUsed / 140_000` (token-based) but Claude's actual rate limit is **message-count based** (~45 messages/5h for Pro)
- **Fix**: `percentUsed = messagesInWindow / MESSAGE_LIMIT (45)` — gauge now reflects real Claude Pro rate limit
- **UI**: `SessionWindowGauge` now shows `X / 45 messages` instead of token count

---

## Verification

1. `npm run dev` starts without errors
2. `curl localhost:3000/api/overview` returns valid JSON with `totalSessions: 25`
3. `curl localhost:3000/api/window` returns `msUntilReset` counting down
4. `curl localhost:3000/api/projects` lists 5 projects
5. Browser: overview page loads charts, gauge shows countdown live
6. Open browser, edit a file in `~/.claude/` → dashboard updates within ~2s (SSE)
7. `npm run type-check` passes with 0 errors
