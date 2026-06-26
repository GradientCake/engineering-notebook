## 1. Remove dead dependencies

- [x] 1.1 Remove `@anthropic-ai/sdk` and `@hono/node-server` from `package.json`; run `bun install` to update the lockfile

## 2. Remove dead code

- [x] 2.1 Remove the `config` CLI command stub and its usage line (`src/index.ts`)
- [x] 2.2 Drop `projects.description` and `journal_entries.commits` from the schema (`src/db.ts`)
- [x] 2.3 Remove dead parser type fields: `RawRecord.subtype`/`uuid`, `ContentBlock.thinking`/`name`/`tool_use_id` (`src/parser.ts`)
- [x] 2.4 Remove `getDb()` and its test (`src/db.ts`, `src/db.test.ts`); keep `_db`/`closeDb()`
- [x] 2.5 Replace the inlined `~/` expansion in `db.ts` with `expandPath()` from `config.ts`
- [x] 2.6 Remove the one-time source-list migration (`src/config.ts`)

## 3. Verify

- [x] 3.1 `bun run check` green (lint + tests + typecheck), confirming no behavior change
