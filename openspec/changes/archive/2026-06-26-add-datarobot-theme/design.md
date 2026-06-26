## Context

All web styling lives in a single `<style>` block in `src/web/views/layout.ts`,
already driven by CSS custom properties in `:root` (`--bg`, `--surface`, `--text`,
…). View modules (`journal.ts`, `projects.ts`, `calendar.ts`, `session.ts`, etc.)
reference those variables, with only a few literal colors left hardcoded inside
`layout.ts` (search highlight `#fef3c7`, status greens/reds `#16a34a`/`#b91c1c`,
danger hover). The app is a Bun + Hono server that renders HTML and swaps
fragments with HTMX; it ships no client JS framework. The current look is a warm
stone palette with Georgia serif headlines.

The chosen visual direction is DataRobot "brand/product" (direction B): cool
neutrals, purple accent, system fonts, no serif. Because styling is already
token-based and centralized, this is a contained refactor.

## Goals / Non-Goals

**Goals:**
- A two-tier token system (palette primitives → semantic roles) as the single
  source of themeable values.
- DataRobot brand re-skin (direction B) using system font stacks only.
- Light (default) and dark themes, switchable via a top-bar toggle, persisted,
  with no flash of the wrong theme on load.
- A small accessibility baseline that the re-skin already touches (focus rings,
  labels, reduced motion).

**Non-Goals:**
- Responsive / `@media` layout reflow (separate change).
- The resizable calendar label column and the transcript username-overlap fix
  (separate changes).
- Bundling DataRobot brand fonts (DM Sans / Fragment Mono) — system stacks only;
  bundling is a possible later follow-up.
- A user-facing "system/auto" theme setting beyond the no-stored-choice fallback.

## Decisions

**Two-tier tokens over flat variables.** Define palette primitives
(`--dr-neutral-*`, `--dr-purple-*`, status hues) then map semantic roles
(`--bg`, `--accent`, `--success`, `--mark`, `--ring`, …) onto them. Dark mode then
overrides only the ~15 semantic roles, not every usage. *Alternative:* keep the
flat list and override each — rejected: more duplication and drift between themes.

**`[data-theme]` on the document element.** Light is the `:root` default; dark is a
`[data-theme="dark"]` block overriding semantic roles. *Alternative:* a CSS
`prefers-color-scheme` media block — rejected as the primary mechanism because the
user's explicit toggle must win over the OS setting; `prefers-color-scheme` is used
only as the no-stored-choice fallback inside the head script.

**Inline head script for pre-paint theme application.** A tiny synchronous script
in `<head>` reads `localStorage.theme` (falling back to `prefers-color-scheme`) and
sets `data-theme` before the body renders. This is correct under HTMX because HTMX
swaps body fragments and never re-runs `<head>`, so a one-time pre-paint set holds
for the session; the toggle updates the attribute and storage at runtime. *Alt:*
server-side theme via cookie — rejected: adds request/response plumbing for a
purely presentational, client-owned preference.

**Re-skin stays inside `layout.ts`.** Since views already use `var(--…)`, applying
direction B and tokenizing the stragglers is confined to `layout.ts`; no other view
module changes. Verified the hardcoded colors are all in `layout.ts`.

## Risks / Trade-offs

- **Flash of wrong theme (FOUC)** → mitigated by the synchronous pre-paint head
  script; covered by a spec scenario and a test asserting the script renders.
- **Contrast regressions in dark mode** → choose dark tokens to meet WCAG AA on
  text and interactive states; the accessibility requirement makes this testable.
- **`localStorage` unavailable (private mode / disabled)** → wrap access in
  try/catch; fall back to OS preference and per-session toggling so rendering never
  breaks (spec scenario covers this).
- **Visual breakage from dropping the serif / palette swap** → low blast radius
  (one file, token-driven); the visual direction was approved against mockups
  before authoring.
- **System fonts are not a literal DM Sans match** → accepted trade-off; the
  palette and accent carry the brand signal, and bundling fonts remains an easy
  follow-up if exact typography is later required.
