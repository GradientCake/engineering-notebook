## Context

`renderGanttGrid` (`calendar.ts`) emits `grid-template-columns: 140px repeat(cols,
1fr)` and a `.gantt-label` link with `white-space: nowrap; overflow: hidden;
text-overflow: ellipsis` (`layout.ts`). The calendar re-renders via HTMX into
`#calendar-page` on week/month navigation.

## Goals / Non-Goals

**Goals:** sensible default width; full name on hover; drag-resize persisted across
HTMX swaps + reloads.

**Non-Goals:** no per-project widths; no column for anything but the name; no resize on
the day columns.

## Decisions

- **Width via `--cal-label-w` on the document element.** The inline grid template reads
  `var(--cal-label-w, 200px)`. Because the var lives on `documentElement` (not the
  swapped content) and is restored in the pre-paint head script, the chosen width
  survives HTMX calendar re-renders and reloads. Default 200px.
- **Delegated pointer drag, not per-render binding.** A single `pointerdown` listener
  on `document` (in the layout) checks for `.gantt-resize`, so it keeps working after
  HTMX replaces the grid — no re-binding, no JS framework. Width clamped to [120, 480];
  persisted to `localStorage` on `pointerup`. ~20 lines.
- **Handle in the corner cell.** The sticky top-left `.gantt-corner` gets a
  `col-resize` handle on its right edge (spreadsheet-style). Header-height grab target;
  good enough without restructuring the grid.
- **Keep ellipsis + add `title`.** Truncation stays (predictable layout); the tooltip
  and the drag both recover the full name. Cheaper than auto-sizing the column to the
  longest name (which would jump width per data set and waste space).

## Risks / Trade-offs

- **localStorage unavailable** → wrapped in try/catch; falls back to the 200px default
  and per-session drag (consistent with the theme toggle).
- **Header-height grab target is smallish** → acceptable; `col-resize` cursor signals
  it. `ponytail:` a full-height handle would need a grid overlay — not worth it.
- **Drag is DOM/pointer logic** → unit-test the markup (var, title, handle); verify the
  drag + persistence with Playwright.
