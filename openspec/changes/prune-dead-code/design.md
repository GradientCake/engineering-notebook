## Context

Output of a ponytail repo audit. All findings are dead/duplicated/stale internals;
none are specced behavior. The risk is accidental ripple, so each cut is verified by
grepping callers before removal.

## Goals / Non-Goals

**Goals:** remove the verified dead weight; keep `bun run check` green; zero runtime
behavior change.

**Non-Goals:** no refactoring beyond the listed cuts; no spec changes (archive
`--skip-specs`).

## Decisions

- **Scope trimmed from the audit after caller-grep.** `getSummarizer` default kept
  (`sync.ts:202` omits the arg). `readStream` kept (reused, null-guarded). `closeDb()`
  signature kept (7 callers; a handle param is a bigger diff than the cut saves).
- **DB columns dropped from the schema only.** No migration: the columns were never
  read/written, and tests build fresh DBs. Existing local DBs keep the unused columns
  harmlessly.
- **`getDb` removed, `_db` singleton kept.** `_db` still backs the no-arg `closeDb()`,
  which has real production + test callers.

## Risks / Trade-offs

- **A "dead" symbol actually has a caller** → mitigated by grepping each before
  removal (already caught the `getSummarizer`/`sync.ts` case) and by `bun run check`.
- **Dropping a schema column breaks an INSERT/SELECT** → verified `description` and
  `commits` appear only in the `CREATE TABLE`, nowhere else.
