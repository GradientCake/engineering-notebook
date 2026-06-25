# DataRobot LLM Gateway provider for summarization

**Date:** 2026-06-25
**Status:** Approved — ready for implementation plan

## Problem

`engineering-notebook summarize` generates journal entries with an LLM. Today the
only LLM path is `summarizeGroup()` in `src/summarize.ts`, which calls
`@anthropic-ai/claude-agent-sdk`'s `query()` — riding the user's local Claude Code
session auth. We want to optionally route summarization through DataRobot's
**LLM Gateway** so the tool can be shared across DataRobot colleagues who have
DataRobot credentials but may not want to use a Claude Code subscription. The
Claude Code path must remain available and stay the default.

The intent is to grow this into an **internal DataRobot team tool**, accreting
additional DataRobot-specific features over time. See Distribution below.

## Distribution / repository

- This work lands in a **new internal DataRobot repository** — not a fork of
  `prime-radiant-inc/engineering-notebook`. Rationale: the goal is a long-lived
  internal tool with DataRobot-specific extensions, which the fork model does not
  serve (DataRobot policy treats forks as short-lived, PR-back-only, hosted in
  `datarobot-forks`). A new internal repo is the sanctioned pattern for net-new
  internal tooling and avoids the fork policy entirely.
- Target: a **private repo in the `datarobot` org, internal-only** (not
  `datarobot-community` — this stays internal to the team). It picks up the
  baseline repo hygiene for the `datarobot` org: private, DRCODEOWNERS, branch
  protection, SDTK-bootstrapped where applicable.
- **Apache-2.0 attribution (required):** the codebase is reused under Apache 2.0,
  so retain the upstream `LICENSE`, preserve existing copyright/notices, and add a
  provenance note (README line + `NOTICE`) crediting
  `prime-radiant-inc/engineering-notebook` as the origin.
- The OSS-in-product compliance process (ALARA, legal license review, Production
  Software checklist) does **not** apply — this is internal engineer tooling, not
  software shipped in the DataRobot product.

## Goals

- Add a configurable `provider` with two options: `claude-code` (default, unchanged)
  and `datarobot` (LLM Gateway).
- DataRobot mode calls the OpenAI-compatible gateway chat-completions endpoint,
  authenticated with the standard DataRobot API token.
- Default to a Claude model via the gateway, with the model **configurable** so
  colleagues can swap it as providers deprecate/add models.
- Warn at startup if the configured gateway model is missing, inactive, or
  deprecated — telling the user to update their selection.
- No behavior change for existing installs (default stays `claude-code`).

## Non-goals

- Editing provider/model from the **web Settings page** (config file + env only for
  now; easy follow-up).
- DataRobot **deployed-LLM** mode (deployment-id endpoint). Gateway only.
- Streaming, retry layers, or new npm dependencies.

## Grounding (DataRobot LLM Gateway)

- **Base path:** `{DATAROBOT_ENDPOINT}/genai/llmgw` where `DATAROBOT_ENDPOINT` is e.g.
  `https://app.datarobot.com/api/v2` (or `https://app.eu.datarobot.com/api/v2`).
- **Chat completions:** `POST {DATAROBOT_ENDPOINT}/genai/llmgw/chat/completions`,
  OpenAI-compatible. Auth: `Authorization: Bearer $DATAROBOT_API_TOKEN`.
- **Catalog (list models):** `GET {DATAROBOT_ENDPOINT}/genai/llmgw/catalog/` returns
  `data[]` of model entries carrying a model id, an active flag, and deprecation
  metadata (deprecation flag, retirement date, suggested replacement). The SDK's
  `get_available_models()` returns active, non-deprecated models by default, which
  confirms the deprecation signal lives on the catalog entries.
- **Deprecation policy:** a deprecated LLM is supported for ~90 more days, so a
  non-fatal startup warning with the retirement date + suggested replacement is the
  right UX.

> Implementation note: confirm exact catalog field casing (`isActive` vs `is_active`,
> deprecation/retirement/replacement field names) against a live catalog response.
> The design does not depend on exact names — the check reads whatever fields signal
> not-found / inactive / deprecated and degrades gracefully if the schema differs.

## Architecture

### Provider abstraction

The only thing that varies between providers is *prompt string → response text*
(plus the model name recorded in `model_used`). Grouping, `buildSummaryPrompt`,
`parseSummaryResponse`, and `upsertJournalEntry` are unchanged.

```ts
type Summarizer = {
  modelName: string;                          // recorded in journal_entries.model_used
  complete(prompt: string): Promise<string>;  // returns raw response text
};
```

Two implementations:

- **`claude-code`** — wraps today's `@anthropic-ai/claude-agent-sdk` `query()` call
  verbatim. Default.
- **`datarobot`** — `POST {endpoint}/genai/llmgw/chat/completions` via plain `fetch`
  (Bun global; no new dependency). Returns `choices[0].message.content`.

A resolved `SummarizerConfig` (provider, endpoint, model) is built from `Config` and
threaded into `summarizeAll()` and `summarizeGroup()` — the two existing entry points
called from both the CLI (`index.ts`) and the web server (`SyncManager` in `sync.ts`).

### Config (`src/config.ts`)

New fields with safe defaults (existing installs untouched):

| Field | Default | Notes |
|---|---|---|
| `provider` | `"claude-code"` | `"claude-code"` \| `"datarobot"` |
| `datarobot_endpoint` | `""` | empty → resolves to `DATAROBOT_ENDPOINT` env, then `https://app.datarobot.com/api/v2` |
| `datarobot_model` | a Claude model id (exact catalog string confirmed at impl time) | overridable; the field colleagues update as models churn |

**The API token is never stored in config.** Read from the `DATAROBOT_API_TOKEN`
environment variable only (per DataRobot credential rules — `op://` reference or
shell env at the colleague's discretion).

### DataRobot provider module (new `src/datarobot.ts`)

- `createDataRobotSummarizer(cfg): Summarizer`
  - Fails fast with an actionable message if `DATAROBOT_API_TOKEN` is unset
    (mirrors the existing `getClaudeAuthIssue` pattern).
  - `complete(prompt)`: POST OpenAI-shaped body
    `{ model, messages: [{ role: "user", content: prompt }], max_tokens, temperature }`,
    `Authorization: Bearer` header. On non-2xx, throw with status + body snippet so it
    lands in the existing per-group `errors[]` array.
  - Include a short code comment showing the equivalent
    `client.chat.completions.create()` call so the DataRobot-docs idiom is recognizable.
- `checkDataRobotModel(cfg): Promise<string | null>` — deprecation/availability check
  (see below). Returns a warning string or `null`.

### Startup deprecation check

`checkDataRobotModel(cfg)`:

1. `GET {endpoint}/genai/llmgw/catalog/` with Bearer token.
2. Find the entry whose model id matches `datarobot_model`.
3. Produce a **non-fatal** warning if:
   - **not found** → warn and list available active model ids;
   - **inactive** → warn it is no longer active;
   - **deprecated** → warn with retirement date + suggested replacement, and tell the
     user to update `datarobot_model`.
4. **Resilient:** any failure (network error, gateway disabled, schema drift,
   non-2xx) → return a soft warning (or `null`) and never throw. The check must never
   block summarization.

**When it runs** (only when `provider === "datarobot"`):
- once at `serve` startup (printed to console);
- once at the start of `summarize`, before the group loop.

### Error handling

| Condition | Behavior |
|---|---|
| `DATAROBOT_API_TOKEN` unset (provider=datarobot) | Fail fast, message names the env var |
| Chat-completion HTTP error | Per-group entry in existing `errors[]`; loop continues |
| Catalog / deprecation check failure | Warning only; summarization proceeds |

## Testing

- `complete()` parses the OpenAI chat-completion shape — mock `fetch`, no network.
- `checkDataRobotModel` against sample catalog JSON: found-active (no warning),
  not-found, inactive, deprecated-with-replacement.
- Config defaults + provider resolution (empty endpoint resolves correctly; default
  provider is `claude-code`).
- Existing `claude-code` summarize tests stay green (default path unchanged).
- No test hits the real network; the HTTP boundary (`fetch`) is injected/mocked.

## Files touched

- `src/config.ts` — new fields + defaults + endpoint resolution helper.
- `src/summarize.ts` — accept `SummarizerConfig`, route to the chosen `Summarizer`,
  record correct `model_used`.
- **new** `src/datarobot.ts` — provider + catalog/deprecation check.
- `src/index.ts` — run the startup deprecation check for `serve` and `summarize`.
- `src/sync.ts` — thread `SummarizerConfig` through `SyncManager`'s summarize calls.
- `README.md` — provider config, the two env vars, model selection, deprecation
  behavior, and a provenance note crediting the upstream project.
- `NOTICE` — attribution for the Apache-2.0 reuse (origin: `prime-radiant-inc/engineering-notebook`).
- Tests for `datarobot.ts` and config changes.

Repository bootstrap (new internal repo) is a separate setup step from the code
change, handled in the implementation plan: create the repo, retain `LICENSE`,
add `NOTICE`/provenance, set DRCODEOWNERS + branch protection, push.

## Open follow-ups (not in this scope)

- Provider/model controls in the web Settings page.
- DataRobot deployed-LLM (deployment-id) mode.
