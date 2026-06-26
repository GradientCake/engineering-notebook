## Why

The repo has no lint or format gate — CI runs only `bun test` and `tsc --noEmit`.
Style and common-bug drift goes uncaught, and there's no automated formatter, so
consistency depends on memory and review. A single fast tool can close that gap
without adding a heavy toolchain.

## What Changes

- Add **Biome** (`@biomejs/biome`) as a dev dependency with a `biome.json` config
  tuned to the existing code style (2-space indent, double quotes, semicolons) to
  minimize reformatting churn.
- Add `lint` (`biome check`) and `format` (`biome format --write`) scripts and fold
  `lint` into the existing `check` script.
- Add a **`lint` job** to `.github/workflows/ci.yml`.
- Make **`lint` a required status check** on `main` (consistent with `test`,
  `typecheck`, and `Cursor Bugbot`).
- Apply Biome's safe autofixes and resolve or explicitly disable remaining findings
  so the initial gate passes clean.

## Capabilities

### New Capabilities
- `code-linting`: automated lint + format enforcement for the TypeScript codebase
  via Biome — the config, the local scripts, the CI job, and the merge gate.

### Modified Capabilities
<!-- None. -->

## Impact

- `package.json` — new dev dependency + `lint`/`format` scripts, `check` updated.
- `biome.json` — new config file.
- `.github/workflows/ci.yml` — new `lint` job.
- Branch protection on `main` — add `lint` to required status checks (ops change).
- Source files — possible formatting/lint autofixes across `src/` (kept minimal by
  matching current style).
- No runtime dependencies; Biome is dev-only.
