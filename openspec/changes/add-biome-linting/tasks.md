## 1. Tooling setup

- [x] 1.1 Add `@biomejs/biome` as a dev dependency (`bun add -d @biomejs/biome`)
- [x] 1.2 Create `biome.json`: formatter 2-space indent; JS formatter double quotes + semicolons; linter from `recommended`; scope via `.gitignore` (lints `src/` + `tests/`, with `node_modules`/`dist` ignored)
- [x] 1.3 Add `lint` (`biome check`) and `format` (`biome format --write`) scripts to `package.json`; fold `lint` into the `check` script

## 2. Apply to codebase

- [x] 2.1 Run `biome format --write` and review the diff; tune config if the reformat churn is larger than expected
- [x] 2.2 Run `biome check --write` to apply safe lint autofixes
- [x] 2.3 Resolve remaining findings; for high-noise/low-value rules, disable them in `biome.json` with a brief comment rather than editing source
- [x] 2.4 Confirm `bun run lint` exits clean

## 3. CI and merge gate

- [x] 3.1 Add a `lint` job to `.github/workflows/ci.yml` (`bun install --frozen-lockfile` then `bun run lint`)
- [ ] 3.2 After the job runs once on the PR, add `lint` to `main`'s required status checks

## 4. Verify

- [x] 4.1 Run `bun run check` and confirm lint + tests + typecheck all pass
- [ ] 4.2 Confirm the CI `lint` job passes on the PR
