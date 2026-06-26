# Project Context

## Purpose

Engineering Notebook is a CLI tool that ingests AI coding session transcripts
(Claude Code, Codex, Cursor), generates LLM-powered daily journal entries, and
serves a browsable web UI. It turns raw AI coding sessions into a searchable,
narrative engineering diary — what was built, what broke, and what was decided.

This repo is an internal DataRobot derivative of
[`prime-radiant-inc/engineering-notebook`](https://github.com/prime-radiant-inc/engineering-notebook),
reused under Apache-2.0. The DataRobot addition is an optional LLM Gateway
summarization provider (see `src/datarobot.ts`).

## Tech Stack

- **Runtime:** Bun v1.1+ (runtime, bundler, test runner, built-in SQLite)
- **Language:** TypeScript (ESM, `type: module`)
- **Web framework:** Hono (`@hono/node-server`)
- **UI:** HTMX (server-rendered HTML, no JS framework)
- **LLM:** Anthropic SDK + Claude Agent SDK; summaries via local `claude` CLI
  (`claude-code` provider, default) or the DataRobot LLM Gateway (`datarobot`
  provider)
- **Storage:** SQLite via `bun:sqlite`

## Project Conventions

### Code Style

- TypeScript strict; type-check with `bun run typecheck` (`tsc --noEmit`).
- ESM imports throughout; no CommonJS.
- Keep modules single-purpose and flat under `src/`.

### Architecture

The CLI has three commands, each backed by a module under `src/`:

- **`ingest`** (`ingest.ts`, `parser.ts`) — scan source dirs, parse JSONL
  transcripts into human-readable conversations, store in SQLite (`db.ts`).
- **`summarize`** (`summarize.ts`, `datarobot.ts`) — group sessions by date and
  project, call an LLM provider to write journal entries.
- **`serve`** (`src/web/`) — Hono server rendering HTMX views
  (`journal`, `projects`, `calendar`, `search`, `session`, `settings`) plus an
  iCal feed. Auto-syncs remote sources on an interval.

Config lives at `~/.config/engineering-notebook/config.json`, loaded via
`config.ts`. Remote SSH sources are synced by `sync.ts`.

### Testing

- `bun test`. Tests are co-located as `*.test.ts` next to the module under test.
- `bun run check` runs tests + type-check together.

### Git Workflow

- Default branch `main`; branch before opening a PR.
- Git hooks live in `.githooks/` (`core.hooksPath` set by `bun install`).

## Domain Context

- **Session / transcript:** one AI coding conversation, stored as JSONL by the
  source tool. Formats differ by tool — Cursor is leaner (no per-message
  timestamps; timestamps derive from file mtimes; project names are raw encoded
  dir strings).
- **Entry:** an LLM-generated daily journal summary for a (date, project) group,
  with headline, summary, topics, and open questions.
- **Day boundary:** controlled by `day_start_hour` so late-night sessions group
  with the prior day.
- **Provider:** the LLM backend for summarization — `claude-code` (local CLI) or
  `datarobot` (LLM Gateway, needs `DATAROBOT_ENDPOINT` + `DATAROBOT_API_TOKEN`).

## Important Constraints

- Secrets (`DATAROBOT_API_TOKEN`) come from environment variables only — never
  config.json or committed files.
- `.claude/` is gitignored in this repo; OpenSpec's local tooling stays untracked.
- Empty `openspec/` dirs aren't committed until a change adds files.
