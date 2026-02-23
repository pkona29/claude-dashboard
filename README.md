# Claude Dashboard

A personal web dashboard to monitor [Claude Code](https://claude.ai/code) usage. Reads local files from `~/.claude/` — no Anthropic API key or internet connection required.

## Features

- **Overview stats** — sessions, messages, context tokens, cache hit %, plus a full token breakdown (input / output / cache write / cache read), all filterable by date range
- **Date filter** — defaults to Today; presets: Today, Yesterday, 7 days, 30 days, 90 days, Custom, All time
- **Daily Activity Chart** — bar chart of messages / sessions / tool calls per day
- **Tokens by Model** — donut chart with per-slice percentage labels, showing token distribution across Claude models
- **Activity Heatmap** — hour-of-day usage grid (timezone-aware, local time)
- **Cache Efficiency** — stacked bar showing fresh input vs cache-created vs cache-read per model
- **5-Hour & Weekly Window Gauge** — live countdown to rate-limit reset with token usage bar; supports manual time override and token-limit calibration from the Claude app
- **Projects Table** — sortable table of all projects with token usage, cache %, last active, and model badges
- **Sessions List** — recent sessions with first prompt, duration, message count, model, and git branch
- **Real-time updates** — SSE stream via `chokidar` pushes fresh data within ~500ms of any file change in `~/.claude/`

## Prerequisites

- Node.js 18+
- [Claude Code](https://claude.ai/code) installed and used at least once (so `~/.claude/` exists)

## Setup

```bash
git clone <this-repo>
cd claude-dashboard
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Commands

```bash
npm run dev      # Start dev server (hot reload)
npm run build    # Production build
npm run start    # Start production server
npm run lint     # ESLint check
```

## Data Sources

All data is read locally — nothing is sent over the network.

| File | Used for |
|------|----------|
| `~/.claude/stats-cache.json` | Overview stats, daily activity, model usage, hour counts |
| `~/.claude/projects/[slug]/*.jsonl` | Per-message token data; 5-hour / weekly rolling window |
| `~/.claude/projects/[slug]/sessions-index.json` | Session metadata (summary, first prompt, message count) |
| `~/.claude/dashboard-config.json` | Persisted token limits from calibration |

## 5-Hour & Weekly Window Gauge

The gauges track Claude's rate-limit windows. Each card shows:

- Token breakdown (input / output / cache write / cache read) for the window
- A progress bar and countdown timer once a token limit is calibrated
- **Set time** — manually enter the remaining reset time shown in the Claude app (Settings → Usage)
- **Calibrate** — enter the % used shown in the Claude app to calculate and persist your exact token limit in `~/.claude/dashboard-config.json`

## Tech Stack

- **Next.js 14** (App Router) + **TypeScript** — API routes read local files via `fs`; no separate backend
- **Tailwind CSS** + **shadcn/ui** — Card, Badge, Table primitives
- **Recharts** — all charts
- **chokidar** — file watching for SSE real-time updates
