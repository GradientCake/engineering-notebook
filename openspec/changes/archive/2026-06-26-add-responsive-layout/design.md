## Context

All layout CSS is one `<style>` block in `layout.ts`, already token-driven. The
desktop layout depends on `html, body { height: 100%; overflow: hidden }` plus a flex
row of fixed-width panels. Panels are independent divs already populated by HTMX, so
reflow is pure CSS — no markup or JS change.

## Goals / Non-Goals

**Goals:** usable single-column layout ≤768px; desktop untouched; CSS-only.

**Non-Goals:** no drawer/hamburger or JS; no tablet-specific breakpoint (one mobile
breakpoint); the resizable calendar column (#3) and transcript-overlap fix (#4) stay
out.

## Decisions

- **One breakpoint, stacked scroll** (chosen over a one-panel drawer): smallest diff,
  zero JS, fine for an internal tool. Upgrade path: a CSS checkbox/`<details>` drawer
  if mobile use grows — `ponytail:` comment marks it.
- **Relax the full-height lock inside the media query only.** At ≤768px:
  `html, body { height: auto; overflow: visible }`, `.panels { flex-direction:
  column; overflow: visible }`, panels go `width: auto` with a bottom border replacing
  the right border. Desktop rules are untouched outside the query.
- **Top bar wraps** (`flex-wrap: wrap`, `height: auto`) and the search field becomes
  `flex: 1; width: auto; min-width: 0`.

## Risks / Trade-offs

- **Stacked nav-before-content is a weak mobile pattern** → accepted for v1; the
  upgrade path is noted. Optionally scroll the detail into view after an HTMX swap
  (reuse the existing `scrollIntoView` script) — only if it's a one-liner.
- **Transcript gutter (88px) is tight on mobile** → known; owned by change #4, not
  widened here.
- **Verification can't be a unit test** → assert the media block renders, and verify
  real reflow with Playwright at 375px + a desktop width.
