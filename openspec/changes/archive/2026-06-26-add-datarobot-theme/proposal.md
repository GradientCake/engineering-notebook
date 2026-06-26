## Why

The web UI uses an ad-hoc warm-stone palette with hardcoded colors and a single
light appearance. It is not aligned with DataRobot branding and offers no dark
mode, despite already being driven by CSS custom properties — so a themeable,
on-brand foundation is low-cost to introduce and unblocks the responsive and
bug-fix work that follows.

## What Changes

- Restructure the `:root` CSS into a two-tier token system: DataRobot palette
  primitives (cool neutrals, purple accent, status colors) and semantic role
  tokens (`--bg`, `--surface`, `--text`, `--accent`, `--success`, `--mark`,
  `--ring`, etc.).
- Re-skin the UI to the DataRobot "brand/product" direction: cool neutral
  surfaces, purple accent on active/selected/link states (background-tint, no
  side-stripe), and the system font stacks for sans and mono. **BREAKING** (visual
  only): the Georgia serif headlines are removed in favor of the sans stack.
- Add a light/dark theme: `:root` is light (default); `[data-theme="dark"]`
  overrides the semantic tokens. A toggle in the top bar persists the choice to
  `localStorage` and falls back to `prefers-color-scheme`. An inline `<head>`
  script applies the theme before first paint to prevent a flash.
- Tokenize the remaining hardcoded colors (search highlight, connection/sync
  status greens and reds, danger hover) so both themes render correctly.
- Fold in low-cost accessibility fixes that the re-skin touches anyway: visible
  focus rings via `--ring`, `aria-label`s on icon-only controls, and a
  `prefers-reduced-motion` guard on the pulse-fade animation.

## Capabilities

### New Capabilities
- `ui-theming`: DataRobot-branded design tokens and light/dark theme switching
  for the web UI — the semantic token contract, the brand re-skin, theme
  selection and persistence, and the accessibility baseline that depends on theme
  tokens.

### Modified Capabilities
<!-- None — openspec/specs/ is empty; this is the first capability. -->

## Impact

- `src/web/views/layout.ts` — the `<style>` token blocks, top-bar markup (theme
  toggle), inline head theme script, and accessibility attributes. Other view
  modules already reference `var(--…)` tokens and need no changes.
- `src/web/server.test.ts` — assertions for toggle/head-script rendering, both
  theme token blocks present, and no regression in rendered pages.
- Fonts: system stacks only (`system-ui` / `ui-monospace`) — no bundled fonts, no
  new runtime dependencies, fully offline.
- Out of scope (later changes): responsive `@media` reflow, the resizable
  calendar label column, and the transcript username-overlap fix.
