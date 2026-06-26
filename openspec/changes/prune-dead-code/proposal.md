## Why

A ponytail over-engineering audit found dead weight: two never-imported runtime
dependencies, a `TODO` CLI stub, unused schema columns and parser type fields, an
unused export, a duplicated path helper, and a stale pre-release config migration.
Remove it before building the next feature — less surface to carry.

## What Changes

- Remove unused runtime deps `@anthropic-ai/sdk` and `@hono/node-server` (verified
  zero imports in `src/`).
- Remove the `config` CLI command (a `TODO: config` stub) and its usage line.
- Drop unused DB columns `projects.description` and `journal_entries.commits`
  (declared in the schema, never read or written).
- Drop dead parser type fields (`RawRecord.subtype`/`uuid`,
  `ContentBlock.thinking`/`name`/`tool_use_id`) — declared, never accessed.
- Remove the unused `getDb()` export and its lone test (callers pass the `Database`
  handle explicitly; the `_db`/`closeDb()` pair stays — it has real callers).
- Replace the inlined `~/` expansion in `db.ts` with the existing `expandPath()`.
- Remove the one-time source-list migration in `config.ts` (pre-release shape, no
  users to migrate).

**Not changed** (verified during scoping): `getSummarizer`'s default param stays —
`sync.ts` relies on it; the `readStream` helper stays — it's reused and null-guarded;
`closeDb()` keeps its no-arg signature — changing it would touch 7 call sites for no
gain.

## Capabilities

### New Capabilities
<!-- None. -->

### Modified Capabilities
<!-- None — removal of dead, unspecced internals. No spec-level behavior changes;
     archive with `--skip-specs`. -->

## Impact

- `package.json` / `bun.lock` — two deps removed.
- `src/index.ts`, `src/db.ts`, `src/parser.ts`, `src/config.ts` — deletions.
- `src/db.test.ts` — drop the `getDb` test.
- No runtime behavior change; `bun run check` must stay green.
