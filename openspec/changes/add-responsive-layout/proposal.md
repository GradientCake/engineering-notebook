## Why

The web UI is desktop-only: `html, body { overflow: hidden }`, fixed panel widths
(200px + 400px), a non-wrapping top bar, and zero `@media` queries. Below ~768px it's
unusable. A CSS-only breakpoint makes it work on a phone without adding any JS.

## What Changes

- Add a `@media (max-width: 768px)` block in `layout.ts`:
  - Three-panel layout stacks into one scrolling column (index → list → detail);
    page scrolls (relax `overflow: hidden`; panels go full-width with bottom borders).
  - Top bar wraps; the search field flexes instead of a fixed 180px.
  - Calendar toolbar wraps; the gantt keeps its existing horizontal scroll.
  - Tighter padding on `single-content` (search/settings) and panels.
- Desktop layout is unchanged.

**Out of scope** (separate changes): the resizable calendar label column (#3) and the
transcript username-overlap fix (#4) — the absolute-gutter transcript label is left
as-is here; #4 owns it. No JS, no drawer (upgrade path if mobile use grows).

## Capabilities

### New Capabilities
- `responsive-layout`: the web UI adapts to narrow viewports — single mobile
  breakpoint that stacks the panels, enables scrolling, and reflows the top bar.

### Modified Capabilities
<!-- None. -->

## Impact

- `src/web/views/layout.ts` — one `@media` block + minor base-rule tweaks; no other
  view changes (panels are already separate divs).
- `src/web/server.test.ts` — assert the breakpoint + stacking rule render.
- No runtime behavior change beyond CSS; `bun run check` stays green.
