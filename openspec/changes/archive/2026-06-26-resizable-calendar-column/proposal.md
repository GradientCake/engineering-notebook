## Why

The calendar Gantt's project-name column is a hardcoded 140px with `text-overflow:
ellipsis` and no tooltip, so longer names (e.g. `engineering-notebook`, encoded Cursor
paths) are cut off with no way to read them — the original bug that kicked off the UI
work.

## What Changes

- Widen the default name column from 140px to **200px**, driven by a `--cal-label-w`
  CSS variable so it can be changed at runtime.
- Add a native `title` tooltip on each label so any still-too-long name shows in full
  on hover.
- Make the column **drag-resizable**: a `col-resize` handle on the column divider
  updates `--cal-label-w` (clamped), persisted to `localStorage` and restored before
  paint. A small delegated pointer handler — survives HTMX calendar re-renders.

## Capabilities

### New Capabilities
- `calendar-view`: the calendar Gantt's project-name column is readable (sensible
  default width + hover tooltip) and user-resizable (drag, persisted).

### Modified Capabilities
<!-- None. -->

## Impact

- `src/web/views/calendar.ts` — grid template uses the CSS var; label gets a `title`;
  the corner cell gets a resize handle.
- `src/web/views/layout.ts` — `--cal-label-w` token; handle CSS; restore-on-load +
  the delegated drag script.
- `src/web/views/calendar.test.ts` (new) — assert the grid uses the var, labels carry
  a `title`, and the handle renders. Drag behavior verified with Playwright.
- CSS + small JS; `bun run check` stays green.
