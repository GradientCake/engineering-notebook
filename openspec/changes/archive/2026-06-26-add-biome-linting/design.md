## Context

The codebase is 100% TypeScript on Bun (Hono + HTMX). CI (`.github/workflows/ci.yml`)
has two jobs — `test` (`bun test`) and `typecheck` (`tsc --noEmit`) — both required
on `main`, alongside `Cursor Bugbot`. There is no linter or formatter, and no
ESLint/Prettier/Biome config anywhere. Code style today is 2-space indent, double
quotes, semicolons, ESM.

## Goals / Non-Goals

**Goals:**
- One fast tool for both lint and format, minimal dependency footprint.
- A config that matches current style so adoption is near-zero-diff.
- Local parity with CI (`bun run check` runs the same gate) and a required `lint`
  check on `main`.

**Non-Goals:**
- Type-aware lint rules (kept by `tsc`; Biome's type-aware support is limited).
- Linting YAML/Markdown (out of scope; could add `actionlint` later).
- A large rule expansion — start from Biome's recommended set, tune noise down.

## Decisions

**Biome over ESLint+Prettier.** One Rust binary, one dev dependency, fast, and lint
+ format in a single config. ESLint+Prettier is more configurable and type-aware but
is two tools, a heavier dep tree, and slower — unjustified for a small single-language
repo. *Alternative considered:* oxlint — faster still but fewer rules and no
formatter, so it would not replace Prettier; better as a future complement.

**Config matches existing style.** Set `formatter` to 2-space indent and
`javascript.formatter` to double quotes + semicolons so `biome format` produces
near-zero diff on current files. Start `linter` from `recommended`; if the
recommended set flags high-noise/low-value rules on this code (e.g. the HTML-in
template-string builders in `layout.ts`), disable those specific rules in
`biome.json` with a comment rather than mass-editing source.

**Required check parity.** Add `lint` to `main`'s required status checks so it gates
merges exactly like `test`/`typecheck`. This also means a PR where the `lint` job
doesn't report will block — acceptable since CI runs it on every PR.

## Risks / Trade-offs

- **Large autofix/format diff on first run** → mitigated by tuning the formatter to
  current style first, then committing the formatting pass as its own step so the
  functional change stays reviewable.
- **Noisy recommended rules** → disable specific rules in `biome.json` (documented)
  instead of sprinkling ignore comments through source.
- **Required `lint` check could block if the job is renamed/missing** → keep the CI
  job name and the required-check context string in sync (`lint`).
- **TDD doesn't apply** to config/CI files; verification is `bun run lint` + `bun run
  check` green locally and the CI job passing on the PR.
