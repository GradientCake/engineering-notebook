# DataRobot LLM Gateway Provider Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add an opt-in `datarobot` summarization provider that calls the DataRobot LLM Gateway, keeping `claude-code` as the default, and warn at startup if the configured gateway model is deprecated/unavailable.

**Architecture:** Introduce a `Summarizer` interface (`{ modelName, complete(prompt) }`) with two implementations — the existing Claude Code agent-SDK path and a new DataRobot LLM Gateway path (plain `fetch` against the OpenAI-compatible `/genai/llmgw/chat/completions`). `summarizeAll`/`summarizeGroup` become provider-agnostic by taking `Config` and resolving the summarizer internally. A defensive catalog check runs at `serve`/`summarize` startup. The work lands in a new private `datarobot`-org repo (reused under Apache-2.0 with attribution), not a fork.

**Tech Stack:** Bun (runtime, `bun:sqlite`, `bun:test`), TypeScript, Hono. No new dependencies — Bun's global `fetch`.

## Global Constraints

- Provider default stays `"claude-code"` — existing installs must behave identically. (verbatim: "No behavior change for existing installs")
- DataRobot API token comes from the `DATAROBOT_API_TOKEN` env var **only** — never written to `config.json`.
- DataRobot endpoint resolves: `config.datarobot_endpoint` (trimmed, non-empty) → `DATAROBOT_ENDPOINT` env → `https://app.datarobot.com/api/v2`. Strip trailing slashes.
- Gateway endpoints: chat = `POST {endpoint}/genai/llmgw/chat/completions` (OpenAI-compatible); catalog = `GET {endpoint}/genai/llmgw/catalog/`. Auth header: `Authorization: Bearer {token}`.
- The deprecation/catalog check is **non-fatal** — any failure warns and continues; it never blocks summarization.
- Catalog field casing is unverified upstream — parse both `camelCase` and `snake_case`, treat missing fields gracefully.
- No network in tests — inject a fake `fetch` into provider functions.
- Target repo: `datarobot/engineering-notebook-dr` (internal visibility), created from `datarobot/fde-customer-template`. Retain `LICENSE`; add `NOTICE` + README provenance crediting `prime-radiant-inc/engineering-notebook`.
- Upstream already ships Bun CI (`.github/workflows/ci.yml` with `test` + `typecheck` jobs), `release.yml`, and `.githooks/pre-commit`. Keep these; do NOT replace with the template's Python CI. Required status-check contexts on `main` are `test`, `typecheck`. (Gitleaks secret-scanning is a recommended fast-follow, not in the baseline — the org-licensed action could block a required check.)
- Baseline import is a single squashed commit; the LLM-gateway feature lands as the first reviewed PR after branch protection is enabled.

---

### Task 1: Baseline import into `datarobot/engineering-notebook-dr`

The repo already exists (created from `datarobot/fde-customer-template`, Python-oriented, `main` **not** yet protected). This task assembles our Bun/TS codebase + Bun-adapted governance and imports it as a single squashed commit onto `main`, then enables branch protection. **Outward action:** the force-push to `main` and the branch-protection step are irreversible-ish — confirm before running them.

**Files (created/modified in the working tree before import):**
- Create: `NOTICE`, `.github/CODEOWNERS`, `.github/pull_request_template.md`, `.github/workflows/ci.yml`, `taskfile.yml`, `.pre-commit-config.yaml`, `scripts/setup-repo.sh`
- Modify: `README.md` (provenance note), `.gitignore` (merge)

**Interfaces:**
- Consumes: nothing.
- Produces: `origin` → `datarobot/engineering-notebook-dr`; a protected `main`; a `datarobot-llm-gateway` working branch for Tasks 2–7.

- [ ] **Step 1: Set up remotes**

```bash
git remote rename origin upstream 2>/dev/null || true
git remote remove origin 2>/dev/null || true
git remote add origin https://github.com/datarobot/engineering-notebook-dr.git
git remote -v
```

Expected: `origin` → `engineering-notebook-dr`, `upstream` → `prime-radiant-inc/engineering-notebook`.

- [ ] **Step 2: Add the `NOTICE` attribution file**

```
engineering-notebook-dr (DataRobot internal derivative)

This product includes software originally developed by Prime Radiant, Inc.
as the "engineering-notebook" project:
  https://github.com/prime-radiant-inc/engineering-notebook

Licensed under the Apache License, Version 2.0 (see LICENSE).

Modifications by DataRobot, Inc. add an optional DataRobot LLM Gateway
summarization provider and related internal features.
```

- [ ] **Step 3: Add a provenance note to the README**

Insert immediately after the first paragraph of `README.md` (after line 5):

```markdown
> **DataRobot internal note:** This is an internal DataRobot derivative of
> [`prime-radiant-inc/engineering-notebook`](https://github.com/prime-radiant-inc/engineering-notebook),
> reused under Apache-2.0 (see `LICENSE`/`NOTICE`). It adds an optional DataRobot
> LLM Gateway summarization provider. See [Summarization providers](#summarization-providers).
```

- [ ] **Step 4: Add the template's governance files, Bun-adapted**

> **Revised during execution:** upstream already ships Bun `ci.yml` (`test` + `typecheck`), `release.yml`, and `.githooks/pre-commit`. KEEP those — do NOT create the `ci.yml`/`taskfile.yml`/`.pre-commit-config.yaml` shown below. Add ONLY `CODEOWNERS`, the PR template, and `setup-repo.sh` (with contexts `["test","typecheck"]`). Gitleaks is a fast-follow.

Create `.github/CODEOWNERS`:

```
# All files owned by the FDE team — every PR auto-requests their review.
* @datarobot/fde-team
```

Create `.github/pull_request_template.md`:

```markdown
## What

<!-- What does this PR change and why? -->

## Testing

<!-- How was this verified? -->

## Checklist

- [ ] `bun run check` passes locally
- [ ] Docs/README updated if behavior changed
```

Create `.github/workflows/ci.yml` (job names match the required status checks):

```yaml
name: CI

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  typecheck:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v6
      - uses: oven-sh/setup-bun@v2
      - run: bun install --frozen-lockfile
      - run: bun run typecheck

  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v6
      - uses: oven-sh/setup-bun@v2
      - run: bun install --frozen-lockfile
      - run: bun test

  pre-commit:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v6
      - uses: actions/setup-python@v6
        with:
          python-version: "3.12"
      - uses: pre-commit/action@v3.0.1
```

Create `taskfile.yml`:

```yaml
version: '3'

tasks:
  typecheck:
    desc: Type-check with tsc
    cmds:
      - bun run typecheck

  test:
    desc: Run the test suite
    cmds:
      - bun test

  check:
    desc: typecheck + test
    deps: [typecheck, test]

  install:
    desc: Install dependencies
    cmds:
      - bun install
```

Create `.pre-commit-config.yaml` (ruff hooks dropped — not a Python project; gitleaks + hygiene kept):

```yaml
repos:
  - repo: https://github.com/gitleaks/gitleaks
    rev: 2ca41cc1372d1e939a6a879f18cdc19fc1cac1ce  # frozen: v8.30.0
    hooks:
      - id: gitleaks

  - repo: https://github.com/pre-commit/pre-commit-hooks
    rev: 3e8a8703264a2f4a69428a0aa4dcb512790b2c8c  # frozen: v6.0.0
    hooks:
      - id: check-added-large-files
      - id: check-merge-conflict
      - id: trailing-whitespace
      - id: end-of-file-fixer
      - id: check-yaml
```

Create `scripts/setup-repo.sh` (template's script, with status-check contexts changed to the Bun jobs):

```bash
#!/usr/bin/env bash
# Run once to lock down the repo. Usage: ./scripts/setup-repo.sh datarobot/engineering-notebook-dr
set -euo pipefail

REPO="${1:-}"
if [[ -z "$REPO" ]]; then
  echo "Usage: $0 datarobot/<repo-name>"
  exit 1
fi

echo "Configuring $REPO..."

gh repo edit "$REPO" --visibility internal --accept-visibility-change-consequences

gh api -X PUT "/orgs/datarobot/teams/fde-team/repos/$REPO" -f permission=push

gh repo edit "$REPO" \
  --enable-squash-merge \
  --enable-merge-commit=false \
  --enable-rebase-merge=false \
  --delete-branch-on-merge

gh api -X PUT "repos/$REPO/branches/main/protection" --input - <<'EOF'
{
  "required_status_checks": {
    "strict": true,
    "contexts": ["test", "typecheck"]
  },
  "enforce_admins": false,
  "required_pull_request_reviews": {
    "dismiss_stale_reviews": true,
    "require_code_owner_reviews": true,
    "required_approving_review_count": 1
  },
  "restrictions": null
}
EOF

echo "Done. $REPO is configured."
```

- [ ] **Step 5: Merge the `.gitignore`**

Replace `.gitignore` with the merged Bun + editor/OS set:

```
# Dependencies
node_modules/

# Build output
dist/

# Database
*.db

# Secrets
.env
*.env

# Tooling / local
.private-journal/
.superpowers/
.claude/

# Editors / OS
.DS_Store
.idea/
.vscode/
*.swp
```

- [ ] **Step 6: Create the squashed import commit on an orphan branch**

This produces a single commit containing the whole tree (app code + adapted governance), with explicit provenance. `$SHA` records the upstream commit we imported from.

```bash
SHA=$(git rev-parse HEAD)
git checkout --orphan import-baseline
git add -A
git commit -m "Initial import from prime-radiant-inc/engineering-notebook @ ${SHA}

Internal DataRobot derivative reused under Apache-2.0 (see LICENSE/NOTICE).
Governance adapted from datarobot/fde-customer-template; CI/tooling converted
to Bun. No functional changes vs upstream in this commit."
```

Expected: one commit on `import-baseline` with all files staged.

- [ ] **Step 7: Verify the tree is clean and tests pass before import**

```bash
bun install
bun run check
```

Expected: typecheck + tests PASS (unchanged upstream behavior).

- [ ] **Step 8: Force-push the baseline to `main` (CONFIRM FIRST — outward action)**

`main` is unprotected and holds only throwaway template scaffolding, so a force-set is safe and intended.

```bash
git push --force origin import-baseline:main
```

Expected: `datarobot/engineering-notebook-dr` `main` now contains our codebase; CI runs.

- [ ] **Step 9: Enable branch protection (CONFIRM FIRST — outward action)**

```bash
chmod +x scripts/setup-repo.sh
./scripts/setup-repo.sh datarobot/engineering-notebook-dr
gh api repos/datarobot/engineering-notebook-dr/branches/main/protection --jq '.required_status_checks.contexts'
```

Expected: prints `["test","typecheck"]`; squash-only merges; code-owner review required.

- [ ] **Step 10: Create the feature branch for Tasks 2–7**

```bash
git checkout -b datarobot-llm-gateway
```

---

### Task 2: Config — provider fields and endpoint resolution

**Files:**
- Modify: `src/config.ts`
- Test: `src/config.test.ts`

**Interfaces:**
- Produces:
  - `type Provider = "claude-code" | "datarobot"`
  - `Config` gains `provider: Provider`, `datarobot_endpoint: string`, `datarobot_model: string`
  - `resolveDataRobotEndpoint(config: Config): string`

- [ ] **Step 1: Write the failing tests**

Add to `src/config.test.ts` inside the `describe("config", ...)` block:

```ts
test("defaultConfig has datarobot provider fields", () => {
  const config = defaultConfig();
  expect(config.provider).toBe("claude-code");
  expect(config.datarobot_endpoint).toBe("");
  expect(typeof config.datarobot_model).toBe("string");
  expect(config.datarobot_model.length).toBeGreaterThan(0);
});

test("loadConfig fills provider defaults for old config files", () => {
  const configPath = join(tempDir, "old-config.json");
  writeFileSync(configPath, JSON.stringify({ port: 4000 }));
  const config = loadConfig(configPath);
  expect(config.provider).toBe("claude-code");
  expect(config.datarobot_endpoint).toBe("");
});

test("resolveDataRobotEndpoint prefers config, strips trailing slash", () => {
  const config = { ...defaultConfig(), datarobot_endpoint: "https://app.datarobot.com/api/v2/" };
  expect(resolveDataRobotEndpoint(config)).toBe("https://app.datarobot.com/api/v2");
});

test("resolveDataRobotEndpoint falls back to env then default", () => {
  const prev = process.env.DATAROBOT_ENDPOINT;
  try {
    delete process.env.DATAROBOT_ENDPOINT;
    expect(resolveDataRobotEndpoint(defaultConfig())).toBe("https://app.datarobot.com/api/v2");
    process.env.DATAROBOT_ENDPOINT = "https://app.eu.datarobot.com/api/v2";
    expect(resolveDataRobotEndpoint(defaultConfig())).toBe("https://app.eu.datarobot.com/api/v2");
  } finally {
    if (prev === undefined) delete process.env.DATAROBOT_ENDPOINT;
    else process.env.DATAROBOT_ENDPOINT = prev;
  }
});
```

Add `resolveDataRobotEndpoint` to the import line at the top of the test file:

```ts
import { loadConfig, saveConfig, defaultConfig, expandPath, resolveDataRobotEndpoint, type Config } from "./config";
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `bun test src/config.test.ts`
Expected: FAIL — `provider` undefined / `resolveDataRobotEndpoint` not exported.

- [ ] **Step 3: Implement config changes**

In `src/config.ts`, add the `Provider` type and extend `Config` (after the existing `RemoteSource` type):

```ts
export type Provider = "claude-code" | "datarobot";
```

Add three fields to the `Config` type:

```ts
  provider: Provider;
  datarobot_endpoint: string;
  datarobot_model: string;
```

Add the default-model constant near the top of `src/config.ts` (single source of truth — `config.ts` has no other imports it could cycle with):

```ts
/** Starting default gateway model. The startup catalog check validates it against the
 *  live gateway and tells the user to update if missing/deprecated, so a slightly-off
 *  default self-corrects with a clear warning. */
export const DEFAULT_DATAROBOT_MODEL = "bedrock/anthropic.claude-3-5-haiku-20241022-v1:0";
```

In `defaultConfig()`, add to the returned object:

```ts
    provider: "claude-code",
    datarobot_endpoint: "",
    datarobot_model: DEFAULT_DATAROBOT_MODEL,
```

At the end of `src/config.ts`, add the resolver:

```ts
/** Resolve the DataRobot API base URL: config → DATAROBOT_ENDPOINT env → default.
 *  Trailing slashes are stripped so callers can append "/genai/llmgw/...". */
export function resolveDataRobotEndpoint(config: Config): string {
  const raw =
    config.datarobot_endpoint?.trim() ||
    process.env.DATAROBOT_ENDPOINT?.trim() ||
    "https://app.datarobot.com/api/v2";
  return raw.replace(/\/+$/, "");
}
```

Note: `loadConfig` already merges over `defaultConfig()` (`{ ...defaultConfig(), ...parsed }`), so old config files inherit the new defaults automatically — no extra migration code needed.

- [ ] **Step 4: Run tests to verify they pass**

Run: `bun test src/config.test.ts`
Expected: PASS (all config tests, old and new).

- [ ] **Step 5: Commit**

```bash
git add src/config.ts src/config.test.ts
git commit -m "feat(config): add provider, datarobot_endpoint, datarobot_model"
```

---

### Task 3: DataRobot provider — chat completion

**Files:**
- Create: `src/datarobot.ts`
- Test: `src/datarobot.test.ts`

**Interfaces:**
- Consumes: `Config`, `resolveDataRobotEndpoint` from `./config`.
- Produces:
  - `type Summarizer = { modelName: string; complete(prompt: string): Promise<string> }`
  - `type FetchFn = typeof fetch`
  - `DEFAULT_DATAROBOT_MODEL: string`
  - `getDataRobotToken(): string | null`
  - `createDataRobotSummarizer(config: Config, fetchFn?: FetchFn): Summarizer`

- [ ] **Step 1: Write the failing tests**

Create `src/datarobot.test.ts`:

```ts
import { describe, test, expect, beforeEach, afterEach } from "bun:test";
import { createDataRobotSummarizer, getDataRobotToken } from "./datarobot";
import { defaultConfig, type Config } from "./config";

describe("datarobot provider", () => {
  let prevToken: string | undefined;

  beforeEach(() => {
    prevToken = process.env.DATAROBOT_API_TOKEN;
    process.env.DATAROBOT_API_TOKEN = "test-token";
  });

  afterEach(() => {
    if (prevToken === undefined) delete process.env.DATAROBOT_API_TOKEN;
    else process.env.DATAROBOT_API_TOKEN = prevToken;
  });

  test("getDataRobotToken returns null when unset", () => {
    delete process.env.DATAROBOT_API_TOKEN;
    expect(getDataRobotToken()).toBeNull();
  });

  test("createDataRobotSummarizer throws a clear error without a token", () => {
    delete process.env.DATAROBOT_API_TOKEN;
    expect(() => createDataRobotSummarizer(defaultConfig())).toThrow(/DATAROBOT_API_TOKEN/);
  });

  test("complete() posts to the gateway and returns message content", async () => {
    let capturedUrl = "";
    let capturedInit: RequestInit | undefined;
    const fakeFetch = (async (url: string | URL | Request, init?: RequestInit) => {
      capturedUrl = String(url);
      capturedInit = init;
      return new Response(
        JSON.stringify({ choices: [{ message: { content: "HEADLINE: Did stuff" } }] }),
        { status: 200, headers: { "content-type": "application/json" } }
      );
    }) as unknown as typeof fetch;

    const config: Config = { ...defaultConfig(), datarobot_endpoint: "https://dr.example/api/v2" };
    const s = createDataRobotSummarizer(config, fakeFetch);
    const out = await s.complete("hello");

    expect(out).toBe("HEADLINE: Did stuff");
    expect(capturedUrl).toBe("https://dr.example/api/v2/genai/llmgw/chat/completions");
    expect(s.modelName).toBe(config.datarobot_model);
    const headers = capturedInit!.headers as Record<string, string>;
    expect(headers["Authorization"]).toBe("Bearer test-token");
    const body = JSON.parse(capturedInit!.body as string);
    expect(body.model).toBe(config.datarobot_model);
    expect(body.messages[0]).toEqual({ role: "user", content: "hello" });
  });

  test("complete() throws with status and body on non-2xx", async () => {
    const fakeFetch = (async () =>
      new Response("forbidden", { status: 403 })) as unknown as typeof fetch;
    const s = createDataRobotSummarizer(defaultConfig(), fakeFetch);
    await expect(s.complete("x")).rejects.toThrow(/403.*forbidden/s);
  });

  test("complete() throws when no content is present", async () => {
    const fakeFetch = (async () =>
      new Response(JSON.stringify({ choices: [] }), {
        status: 200,
        headers: { "content-type": "application/json" },
      })) as unknown as typeof fetch;
    const s = createDataRobotSummarizer(defaultConfig(), fakeFetch);
    await expect(s.complete("x")).rejects.toThrow(/no message content/i);
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `bun test src/datarobot.test.ts`
Expected: FAIL — module `./datarobot` not found.

- [ ] **Step 3: Implement the provider**

Create `src/datarobot.ts`:

```ts
import { type Config, resolveDataRobotEndpoint } from "./config";

export type FetchFn = typeof fetch;

/** Turns a prompt into raw response text. The only thing that varies per provider. */
export type Summarizer = {
  modelName: string;
  complete(prompt: string): Promise<string>;
};

export function getDataRobotToken(): string | null {
  return process.env.DATAROBOT_API_TOKEN?.trim() || null;
}

/** OpenAI-compatible LLM Gateway client. Equivalent to the documented SDK call:
 *    client.chat.completions.create({ model, messages: [{ role: "user", content }] })
 *  where client is an OpenAI client pointed at {endpoint}/genai/llmgw with the DR token. */
export function createDataRobotSummarizer(config: Config, fetchFn: FetchFn = fetch): Summarizer {
  const token = getDataRobotToken();
  if (!token) {
    throw new Error(
      "DATAROBOT_API_TOKEN is not set. Export it (or load via an op:// reference) and retry. " +
        "Required when provider is \"datarobot\"."
    );
  }
  const endpoint = resolveDataRobotEndpoint(config);
  const model = config.datarobot_model;
  const url = `${endpoint}/genai/llmgw/chat/completions`;

  return {
    modelName: model,
    async complete(prompt: string): Promise<string> {
      const res = await fetchFn(url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model,
          messages: [{ role: "user", content: prompt }],
          max_tokens: 1024,
          temperature: 0.3,
        }),
      });

      if (!res.ok) {
        const body = await res.text().catch(() => "");
        throw new Error(`LLM Gateway HTTP ${res.status}: ${body.slice(0, 300)}`);
      }

      const data = (await res.json()) as {
        choices?: { message?: { content?: string } }[];
      };
      const content = data.choices?.[0]?.message?.content;
      if (typeof content !== "string") {
        throw new Error("LLM Gateway returned no message content");
      }
      return content;
    },
  };
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `bun test src/datarobot.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/datarobot.ts src/datarobot.test.ts
git commit -m "feat(datarobot): add LLM Gateway chat-completion summarizer"
```

---

### Task 4: DataRobot catalog deprecation check

**Files:**
- Modify: `src/datarobot.ts`
- Test: `src/datarobot.test.ts`

**Interfaces:**
- Consumes: `Config`, `getDataRobotToken`, `resolveDataRobotEndpoint`, `FetchFn`.
- Produces: `checkDataRobotModel(config: Config, fetchFn?: FetchFn): Promise<string | null>` — returns a human-readable warning string, or `null` if the model is present and healthy.

- [ ] **Step 1: Write the failing tests**

Append to `src/datarobot.test.ts`:

```ts
import { checkDataRobotModel } from "./datarobot";

function catalogFetch(entries: unknown[], status = 200): typeof fetch {
  return (async () =>
    new Response(JSON.stringify({ data: entries }), {
      status,
      headers: { "content-type": "application/json" },
    })) as unknown as typeof fetch;
}

describe("checkDataRobotModel", () => {
  let prevToken: string | undefined;
  beforeEach(() => {
    prevToken = process.env.DATAROBOT_API_TOKEN;
    process.env.DATAROBOT_API_TOKEN = "test-token";
  });
  afterEach(() => {
    if (prevToken === undefined) delete process.env.DATAROBOT_API_TOKEN;
    else process.env.DATAROBOT_API_TOKEN = prevToken;
  });

  const model = defaultConfig().datarobot_model;

  test("returns null when the model is active and not deprecated", async () => {
    const fetchFn = catalogFetch([{ model, isActive: true, isDeprecated: false }]);
    expect(await checkDataRobotModel(defaultConfig(), fetchFn)).toBeNull();
  });

  test("warns and lists available models when not found", async () => {
    const fetchFn = catalogFetch([{ model: "openai/gpt-4o", isActive: true }]);
    const warning = await checkDataRobotModel(defaultConfig(), fetchFn);
    expect(warning).toContain("not available");
    expect(warning).toContain("openai/gpt-4o");
    expect(warning).toContain("datarobot_model");
  });

  test("warns when the model is inactive", async () => {
    const fetchFn = catalogFetch([{ model, isActive: false }]);
    const warning = await checkDataRobotModel(defaultConfig(), fetchFn);
    expect(warning).toContain("no longer active");
  });

  test("warns with retirement date and replacement when deprecated (snake_case)", async () => {
    const fetchFn = catalogFetch([
      {
        model,
        is_active: true,
        is_deprecated: true,
        retirement_date: "2026-09-01",
        suggested_replacement: "bedrock/anthropic.claude-3-7-haiku",
      },
    ]);
    const warning = await checkDataRobotModel(defaultConfig(), fetchFn);
    expect(warning).toContain("deprecated");
    expect(warning).toContain("2026-09-01");
    expect(warning).toContain("bedrock/anthropic.claude-3-7-haiku");
  });

  test("returns a soft warning (never throws) when the catalog call fails", async () => {
    const fetchFn = catalogFetch([], 500);
    const warning = await checkDataRobotModel(defaultConfig(), fetchFn);
    expect(warning).toContain("500");
  });

  test("returns a soft warning when fetch rejects", async () => {
    const fetchFn = (async () => {
      throw new Error("network down");
    }) as unknown as typeof fetch;
    const warning = await checkDataRobotModel(defaultConfig(), fetchFn);
    expect(warning).toContain("network down");
  });

  test("returns null when no token (token error handled elsewhere)", async () => {
    delete process.env.DATAROBOT_API_TOKEN;
    const fetchFn = catalogFetch([{ model, isActive: true }]);
    expect(await checkDataRobotModel(defaultConfig(), fetchFn)).toBeNull();
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `bun test src/datarobot.test.ts`
Expected: FAIL — `checkDataRobotModel` not exported.

- [ ] **Step 3: Implement the catalog check**

Append to `src/datarobot.ts`:

```ts
/** Catalog entry — field casing is unverified upstream, so accept both forms. */
type CatalogEntry = {
  model?: string;
  isActive?: boolean;
  is_active?: boolean;
  isDeprecated?: boolean;
  is_deprecated?: boolean;
  retirementDate?: string;
  retirement_date?: string;
  suggestedReplacement?: string;
  suggested_replacement?: string;
};

const isEntryActive = (e: CatalogEntry): boolean => (e.isActive ?? e.is_active) !== false;

/** Verify the configured model against the live LLM Gateway catalog.
 *  Returns a warning string to print, or null if the model is healthy.
 *  NON-FATAL: any failure returns a soft warning and never throws. */
export async function checkDataRobotModel(
  config: Config,
  fetchFn: FetchFn = fetch
): Promise<string | null> {
  const token = getDataRobotToken();
  if (!token) return null; // missing-token error is surfaced by the summarizer path

  const endpoint = resolveDataRobotEndpoint(config);
  const url = `${endpoint}/genai/llmgw/catalog/`;
  const model = config.datarobot_model;

  let entries: CatalogEntry[];
  try {
    const res = await fetchFn(url, { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) {
      return `Could not verify LLM Gateway model "${model}" (catalog HTTP ${res.status}). Proceeding.`;
    }
    const data = (await res.json()) as { data?: CatalogEntry[] };
    entries = data.data ?? [];
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return `Could not reach the LLM Gateway catalog to verify "${model}" (${msg}). Proceeding.`;
  }

  const match = entries.find((e) => e.model === model);
  if (!match) {
    const available = entries
      .filter(isEntryActive)
      .map((e) => e.model)
      .filter((m): m is string => Boolean(m))
      .slice(0, 20)
      .join(", ");
    return `LLM Gateway model "${model}" is not available. Update datarobot_model in config. Available: ${available}`;
  }

  if (!isEntryActive(match)) {
    return `LLM Gateway model "${model}" is no longer active. Update datarobot_model in config.`;
  }

  const deprecated = match.isDeprecated ?? match.is_deprecated;
  const retire = match.retirementDate ?? match.retirement_date;
  const replacement = match.suggestedReplacement ?? match.suggested_replacement;
  if (deprecated || retire) {
    let msg = `LLM Gateway model "${model}" is deprecated`;
    if (retire) msg += ` (retires ${retire})`;
    msg += ".";
    if (replacement) msg += ` Suggested replacement: ${replacement}.`;
    msg += " Update datarobot_model in config.";
    return msg;
  }

  return null;
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `bun test src/datarobot.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/datarobot.ts src/datarobot.test.ts
git commit -m "feat(datarobot): add non-fatal gateway model deprecation check"
```

---

### Task 5: Route summarization through the provider

**Files:**
- Modify: `src/summarize.ts`
- Test: `src/summarize.test.ts`

**Interfaces:**
- Consumes: `Config` from `./config`; `Summarizer`, `createDataRobotSummarizer` from `./datarobot`.
- Produces:
  - `getSummarizer(config: Config): Summarizer`
  - `upsertJournalEntry(db, group, result, modelUsed: string)` (adds `modelUsed` param)
  - `summarizeGroup(group, db, config, summarizer?: Summarizer)` (signature change)
  - `summarizeAll(db, config, filterDate?, filterProject?, onProgress?)` (signature change)

- [ ] **Step 1: Write the failing test**

Add to `src/summarize.test.ts`. First extend the import:

```ts
import { groupSessionsByDateAndProject, buildSummaryPrompt, parseSummaryResponse, logicalDate, splitConversationByDay, summarizeGroup, getSummarizer } from "./summarize";
import { defaultConfig, type Config } from "./config";
import type { Summarizer } from "./datarobot";
```

Add these tests inside the `describe("summarize", ...)` block:

```ts
test("getSummarizer returns claude-code by default", () => {
  const s = getSummarizer(defaultConfig());
  expect(s.modelName).toContain("claude");
});

test("summarizeGroup uses the injected summarizer and records its model", async () => {
  const groups = groupSessionsByDateAndProject(db);
  const fake: Summarizer = {
    modelName: "bedrock/anthropic.claude-3-5-haiku-20241022-v1:0",
    complete: async () =>
      `HEADLINE: Did the thing
SUMMARY: Built and shipped the thing.
TOPICS: ["thing"]
OPEN_QUESTIONS: []`,
  };
  const config: Config = { ...defaultConfig(), provider: "datarobot" };
  const result = await summarizeGroup(groups[0]!, db, config, fake);
  expect(result.skipped).toBe(false);

  const row = db
    .query(`SELECT headline, model_used FROM journal_entries WHERE project_id = 'myapp'`)
    .get() as { headline: string; model_used: string };
  expect(row.headline).toBe("Did the thing");
  expect(row.model_used).toBe("bedrock/anthropic.claude-3-5-haiku-20241022-v1:0");
});

test("summarizeGroup persists a skip when the summarizer returns SKIP", async () => {
  const groups = groupSessionsByDateAndProject(db);
  const fake: Summarizer = {
    modelName: "test-model",
    complete: async () => "SKIP: just an automated test run",
  };
  const result = await summarizeGroup(groups[0]!, db, defaultConfig(), fake);
  expect(result.skipped).toBe(true);
  expect(result.skipReason).toContain("automated test run");
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `bun test src/summarize.test.ts`
Expected: FAIL — `getSummarizer` not exported / `summarizeGroup` arity mismatch.

- [ ] **Step 3: Implement the provider routing**

In `src/summarize.ts`:

(a) Add imports at the top:

```ts
import { type Config } from "./config";
import { createDataRobotSummarizer, type Summarizer } from "./datarobot";
```

(b) Add the factory and Claude wrapper. Place after the `SUMMARIZE_MODEL` constant:

```ts
/** Build the summarizer for the configured provider. Synchronous; the Claude path
 *  defers its dynamic import to complete(). Throws for "datarobot" if the token is
 *  missing — callers translate that into an error entry. */
export function getSummarizer(config: Config): Summarizer {
  if (config.provider === "datarobot") {
    return createDataRobotSummarizer(config);
  }
  return createClaudeCodeSummarizer();
}

function createClaudeCodeSummarizer(): Summarizer {
  return {
    modelName: SUMMARIZE_MODEL,
    async complete(prompt: string): Promise<string> {
      const { query } = await import("@anthropic-ai/claude-agent-sdk");
      let responseText = "";
      const env = { ...process.env };
      delete env.CLAUDECODE;
      const result = query({
        prompt,
        options: {
          model: SUMMARIZE_MODEL,
          maxTurns: 1,
          tools: [],
          permissionMode: "bypassPermissions",
          allowDangerouslySkipPermissions: true,
          persistSession: false,
          env,
        },
      });
      for await (const message of result) {
        if (message.type === "assistant") {
          const content = message.message.content;
          for (const block of content) {
            if ("text" in block && typeof block.text === "string") {
              responseText += block.text;
            }
          }
        }
      }
      return responseText;
    },
  };
}
```

(c) Change `upsertJournalEntry` to take the model name. Update its signature and replace both `SUMMARIZE_MODEL` literals in its body with `modelUsed`:

```ts
export function upsertJournalEntry(
  db: Database,
  group: SessionGroup,
  result: SummaryResult,
  modelUsed: string
): void {
```

In the skip branch `.run(...)`, change the trailing `SUMMARIZE_MODEL` argument to `modelUsed`. In the non-skip branch `.run(...)`, change the trailing `SUMMARIZE_MODEL` argument to `modelUsed`.

(d) Replace the whole `summarizeGroup` function with the provider-agnostic version:

```ts
/** Run LLM summarization for one group via the configured provider. */
export async function summarizeGroup(
  group: SessionGroup,
  db: Database,
  config: Config,
  summarizer: Summarizer = getSummarizer(config)
): Promise<{ skipped: boolean; skipReason?: string }> {
  const prompt = buildSummaryPrompt(group, config.summary_instructions);
  const responseText = await summarizer.complete(prompt);

  if (!responseText.trim()) {
    throw new Error("Empty response from LLM");
  }

  const parsed = parseSummaryResponse(responseText);
  upsertJournalEntry(db, group, parsed, summarizer.modelName);
  return { skipped: parsed.skipped, skipReason: parsed.skipped ? parsed.skipReason : undefined };
}
```

(e) Replace the `summarizeAll` signature and preflight. Change the function signature to:

```ts
export async function summarizeAll(
  db: Database,
  config: Config,
  filterDate?: string,
  filterProject?: string,
  onProgress?: (done: number, total: number, group: SessionGroup) => void
): Promise<{ summarized: number; skipped: number; skipReasons: string[]; errors: string[] }> {
  const groups = groupSessionsByDateAndProject(db, filterDate, filterProject, config.day_start_hour);
  let summarized = 0;
  let skipped = 0;
  const skipReasons: string[] = [];
  const errors: string[] = [];

  if (groups.length === 0) {
    return { summarized, skipped, skipReasons, errors };
  }

  let summarizer: Summarizer;
  try {
    summarizer = getSummarizer(config);
  } catch (err) {
    errors.push(formatSummarizeError(err));
    return { summarized, skipped, skipReasons, errors };
  }

  if (config.provider === "claude-code") {
    const authIssue = await getClaudeAuthIssue();
    if (authIssue) {
      errors.push(authIssue);
      return { summarized, skipped, skipReasons, errors };
    }
  }

  for (const group of groups) {
    try {
      onProgress?.(summarized + skipped, groups.length, group);
      const result = await summarizeGroup(group, db, config, summarizer);
      if (result.skipped) {
        skipped++;
        if (result.skipReason) skipReasons.push(result.skipReason);
      } else {
        summarized++;
      }
    } catch (err) {
      errors.push(`${group.date}/${group.projectId}: ${formatSummarizeError(err)}`);
    }
  }

  return { summarized, skipped, skipReasons, errors };
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `bun test src/summarize.test.ts`
Expected: PASS (existing tests + the three new ones).

- [ ] **Step 5: Typecheck**

Run: `bun run typecheck`
Expected: PASS — no callers of `summarizeAll`/`summarizeGroup`/`upsertJournalEntry` with the old arity remain in `src/summarize.ts`. (Callers in `index.ts`/`sync.ts` are fixed in Task 6; this step may report errors there — that is expected and resolved next.)

- [ ] **Step 6: Commit**

```bash
git add src/summarize.ts src/summarize.test.ts
git commit -m "feat(summarize): route through pluggable Summarizer provider"
```

---

### Task 6: Wire CLI and SyncManager + startup deprecation check

**Files:**
- Modify: `src/index.ts`
- Modify: `src/sync.ts`

**Interfaces:**
- Consumes: `summarizeAll`, `summarizeGroup` (new signatures); `checkDataRobotModel` from `./datarobot`.
- Produces: no new exports — updates call sites and adds the startup warning.

- [ ] **Step 1: Update the `summarize` CLI command**

In `src/index.ts`, in the `case "summarize"` block, replace the `summarizeAll` call and add the pre-check. Replace lines from `const { summarizeAll } = await import("./summarize");` through the `summarizeAll(...)` call with:

```ts
    if (config.provider === "datarobot") {
      const { checkDataRobotModel } = await import("./datarobot");
      const warning = await checkDataRobotModel(config);
      if (warning) console.warn(`⚠ ${warning}`);
    }

    const { summarizeAll } = await import("./summarize");
    const result = await summarizeAll(db, config, filterDate, filterProject, (done, total, group) => {
      console.log(`[${done + 1}/${total}] Summarizing ${group.projectName} (${group.date})...`);
    });
```

Also update the earlier no-flag preview branch that calls `groupSessionsByDateAndProject` — it is unaffected (it does not call `summarizeAll`), leave it as is.

- [ ] **Step 2: Update the `serve` command startup**

In `src/index.ts`, in the `case "serve"` block, after `const config = loadConfig();` and before `Bun.serve(...)`, add:

```ts
    if (config.provider === "datarobot") {
      const { checkDataRobotModel } = await import("./datarobot");
      const warning = await checkDataRobotModel(config);
      if (warning) console.warn(`⚠ ${warning}`);
    }
```

- [ ] **Step 3: Update `SyncManager` call sites**

In `src/sync.ts`, in `runSummarize()`, replace the `summarizeAll(...)` call (lines 194–201) with:

```ts
      const result = await summarizeAll(this.db, this.config);
```

In `summarizeGroup()`, replace the `summarizeGroup(...)` call (line 220) with:

```ts
    const result = await summarizeGroup(groups[0]!, this.db, this.config);
```

- [ ] **Step 4: Typecheck and run the full test suite**

Run: `bun run check`
Expected: PASS — typecheck clean, all tests green.

- [ ] **Step 5: Smoke-test the CLI help path**

Run: `bun src/index.ts`
Expected: prints `Usage: notebook <ingest|summarize|serve|config>` and exits — confirms the module loads with the new imports.

- [ ] **Step 6: Commit**

```bash
git add src/index.ts src/sync.ts
git commit -m "feat: wire datarobot provider into CLI and sync, warn on deprecated model"
```

---

### Task 7: Document the provider in the README

**Files:**
- Modify: `README.md`

**Interfaces:**
- Consumes: nothing.
- Produces: a `Summarization providers` section and updated config table.

- [ ] **Step 1: Add the config fields to the config table**

In `README.md`, add three rows to the Configuration table (after the `summary_instructions` row):

```markdown
| `provider`             | LLM provider for summaries: `claude-code` or `datarobot`                                 | `"claude-code"`                                |
| `datarobot_endpoint`   | DataRobot API base URL (empty → `DATAROBOT_ENDPOINT` env → `https://app.datarobot.com/api/v2`) | `""`                                     |
| `datarobot_model`      | LLM Gateway model id used when `provider` is `datarobot`                                  | `"bedrock/anthropic.claude-3-5-haiku-20241022-v1:0"` |
```

- [ ] **Step 2: Add the `Summarization providers` section**

In `README.md`, add a new section before `## Configuration`:

```markdown
## Summarization providers

Summaries can be generated by either provider, selected with the `provider` config field:

- **`claude-code`** (default) — uses your local Claude Code session (the `claude` CLI must be installed and logged in). No API key needed.
- **`datarobot`** — uses the DataRobot LLM Gateway. Set two environment variables:

  ```sh
  export DATAROBOT_ENDPOINT="https://app.datarobot.com/api/v2"   # or your region's host
  export DATAROBOT_API_TOKEN="<your DataRobot API token>"        # never put this in config.json
  ```

  Then set `provider` and (optionally) the model in `~/.config/engineering-notebook/config.json`:

  ```json
  { "provider": "datarobot", "datarobot_model": "bedrock/anthropic.claude-3-5-haiku-20241022-v1:0" }
  ```

  **Choosing a model:** `datarobot_model` is whatever your gateway exposes. List available models with:

  ```sh
  curl -s -H "Authorization: Bearer $DATAROBOT_API_TOKEN" \
    "$DATAROBOT_ENDPOINT/genai/llmgw/catalog/" | jq '[.data[] | select(.isActive == true) | .model]'
  ```

  **Deprecation warnings:** at `serve`/`summarize` startup, the tool checks your configured model against the gateway catalog. If it is missing, inactive, or deprecated, it prints a warning (with the retirement date and suggested replacement when available) telling you to update `datarobot_model`. The check never blocks summarization.
```

- [ ] **Step 3: Update the Quick Start note**

In `README.md`, change the summarize Quick Start comment (currently `# 2. Generate journal summaries (requires ANTHROPIC_API_KEY)`) to:

```markdown
# 2. Generate journal summaries (default: your Claude Code session; or set provider=datarobot)
engineering-notebook summarize --all
```

- [ ] **Step 4: Verify the docs build/read correctly**

Run: `bun test`
Expected: PASS (no test depends on README, but confirms nothing regressed).

- [ ] **Step 5: Commit, push, and open the first PR**

```bash
git add README.md
git commit -m "docs: document datarobot summarization provider and model selection"
git push -u origin datarobot-llm-gateway
gh pr create --repo datarobot/engineering-notebook-dr --base main \
  --title "feat: DataRobot LLM Gateway summarization provider" \
  --body "Adds an opt-in \`datarobot\` summarization provider (LLM Gateway, OpenAI-compatible) alongside the default \`claude-code\` path, with a non-fatal startup deprecation check. See docs/superpowers/specs/2026-06-25-datarobot-llm-gateway-provider-design.md."
```

Expected: PR opens against `main`; CI (`typecheck`, `test`, `pre-commit`) runs and must pass; `@datarobot/fde-team` is auto-requested as code owner.

---

## Notes for the implementer

- **Default model id is a best guess.** `bedrock/anthropic.claude-3-5-haiku-20241022-v1:0` may not match your gateway's catalog string exactly. That is by design — run the `curl` from Task 7 Step 2 against your real gateway, and if the id differs, update `DEFAULT_DATAROBOT_MODEL` in `src/config.ts` and the README. The startup check will also surface the correct ids.
- **Catalog field names are unverified.** The parser accepts both `camelCase` and `snake_case` and degrades to a soft warning on anything unexpected. If you confirm the real shape against a live catalog, you can tighten `CatalogEntry`.
- Do not commit any real `DATAROBOT_API_TOKEN`. Tests use the literal `"test-token"`.
```
