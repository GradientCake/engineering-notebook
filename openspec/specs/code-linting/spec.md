# code-linting Specification

## Purpose
TBD - created by archiving change add-biome-linting. Update Purpose after archive.
## Requirements
### Requirement: Lint and format tooling

The project SHALL use Biome for linting and formatting, configured via a
`biome.json` whose formatting options match the existing code style (2-space
indentation, double quotes, semicolons) to avoid gratuitous reformatting. A `lint`
script SHALL run `biome check` and a `format` script SHALL apply formatting.

#### Scenario: Lint script reports a clean tree

- **WHEN** a developer runs `bun run lint` on a clean checkout
- **THEN** Biome runs and exits zero with no errors

#### Scenario: Lint catches a violation

- **WHEN** code is introduced that violates a configured Biome rule
- **THEN** `bun run lint` exits non-zero and reports the violation with file and rule

### Requirement: Lint runs in the combined check

The `check` script SHALL run lint in addition to tests and type-checking, so a
single command verifies the whole quality gate locally.

#### Scenario: check includes lint

- **WHEN** a developer runs `bun run check`
- **THEN** lint, tests, and type-checking all run and the command fails if any fails

### Requirement: Lint is enforced in CI and gates merges

CI SHALL run lint as its own job, and `lint` SHALL be a required status check on
`main` so a PR cannot merge while lint fails.

#### Scenario: CI lint job runs on a pull request

- **WHEN** a pull request is opened against `main`
- **THEN** the CI `lint` job runs and its result is reported as the `lint` check

#### Scenario: Failing lint blocks merge

- **WHEN** the `lint` check is failing on a pull request
- **THEN** the pull request cannot be merged until lint passes

