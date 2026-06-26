## 1. Test first

- [x] 1.1 Add `calendar.test.ts`: seed a project + session, request `/calendar` for that week, and assert the grid template uses `var(--cal-label-w`, each label carries a `title`, and a `.gantt-resize` handle renders

## 2. Implement

- [x] 2.1 `layout.ts`: add `--cal-label-w: 200px` to `:root`; add `.gantt-resize` handle CSS (`col-resize`, sticky in the corner); `.gantt-corner` position relative
- [x] 2.2 `calendar.ts`: grid template → `var(--cal-label-w, 200px) repeat(...)`; add `title` to `.gantt-label`; render the `.gantt-resize` handle in `.gantt-corner`
- [x] 2.3 `layout.ts`: restore `--cal-label-w` from `localStorage` in the pre-paint head script; add the delegated `pointerdown` drag handler (clamp [120,480], persist on pointerup) near the existing body script

## 3. Verify

- [x] 3.1 `bun run check` green (lint + tests + typecheck)
- [x] 3.2 Playwright on `/calendar`: drag the handle → column resizes; reload → width persists; a long name shows full via `title`
