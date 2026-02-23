# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

`claude-dashboard` — a personal web dashboard to monitor Claude Code usage. Reads local files from `~/.claude/` with no Anthropic API calls needed.

See `PLAN.md` for the full implementation plan, algorithms, and design decisions.

## Tech Stack

- **Next.js 14** (App Router) + **TypeScript** + **Tailwind CSS** + **Recharts**
- **shadcn/ui** for Card, Badge, Table primitives
- **chokidar** for file watching (SSE real-time updates)
- API routes run on Node.js and read local files via `fs` — no separate backend needed

## Run Commands

```bash
npm run dev      # Start dev server at http://localhost:3000
npm run build    # Production build
npm run lint     # ESLint check
```

## Architecture

```
src/
├── app/
│   ├── layout.tsx              # Shell: Sidebar + TopBar
│   ├── page.tsx                # Overview page (server component)
│   ├── projects/page.tsx       # Projects table page
│   ├── sessions/page.tsx       # Sessions list page
│   └── api/
│       ├── overview/route.ts   # GET OverviewStats from stats-cache.json
│       ├── projects/route.ts   # GET ProjectStat[] from all project JSONLs
│       ├── sessions/route.ts   # GET SessionStat[] from sessions-index.json
│       ├── window/route.ts     # GET WindowUsage (5-hour rolling window)
│       └── stream/route.ts     # SSE: file change events via chokidar
├── components/
│   ├── layout/                 # Sidebar, TopBar
│   ├── shared/                 # LiveIndicator, useSSE hook
│   ├── overview/               # StatsGrid, DailyActivityChart, TokenModelDonut,
│   │                           #   ActivityHeatmap, CacheEfficiencyBar
│   ├── window/                 # SessionWindowGauge (radial gauge + countdown)
│   ├── projects/               # ProjectsTable (sortable)
│   └── sessions/               # RecentSessionsList
└── lib/
    ├── types.ts                # All shared TypeScript interfaces
    ├── paths.ts                # Path helpers for ~/.claude/* files
    ├── fs-watcher.ts           # Singleton chokidar watcher
    ├── chart-theme.ts          # Model → color mapping
    └── data/
        ├── stats-cache.ts      # Read + parse stats-cache.json
        ├── jsonl-parser.ts     # JSONL parsing + requestId dedup + token sum
        ├── window.ts           # 5-hour rolling window computation
        ├── projects.ts         # Per-project aggregation (30s in-memory cache)
        └── sessions.ts         # Recent sessions list
```

## Data Sources

| Source | Purpose |
|--------|---------|
| `~/.claude/stats-cache.json` | Aggregated totals: daily activity, model usage, hourCounts |
| `~/.claude/projects/[slug]/*.jsonl` | Per-message token data; timestamps for 5h window |
| `~/.claude/projects/[slug]/sessions-index.json` | Session metadata: firstPrompt, summary, messageCount |

## Key Design Decisions

- **requestId deduplication**: Claude Code writes the same `requestId` ~3x per streaming response. `jsonl-parser.ts` uses a `Set<string>` to skip duplicates before summing tokens.
- **5-hour rolling window**: Message-count based (`messagesInWindow / 45`), not token-based. Matches Claude Pro rate limit of ~45 messages/5h. Client-side `setInterval` decrements countdown without re-fetching.
- **Dynamic routes**: All API routes use `export const dynamic = "force-dynamic"` — no static caching.
- **Project name decoding**: Slug format `-Users-pranay-personal-repos-[name]` is decoded to a human-readable display name.
- **SSE real-time updates**: `chokidar` watches `stats-cache.json` + `projects/**/*.jsonl`; debounced 500ms → pushes `overview` + `window` events. Heartbeat ping every 10s.
