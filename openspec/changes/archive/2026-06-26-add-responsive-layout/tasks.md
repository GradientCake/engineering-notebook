## 1. Tests first

- [x] 1.1 Add tests to `server.test.ts`: the home page stylesheet contains `@media (max-width: 768px)` and a panels-stacking rule (`flex-direction: column`)

## 2. Implement the breakpoint

- [x] 2.1 Add a `@media (max-width: 768px)` block in `layout.ts`: stack `.panels` to a column, relax `html, body` overflow/height, panels full-width with bottom borders
- [x] 2.2 Reflow the top bar (wrap, auto height) and make the search field flex
- [x] 2.3 Wrap the calendar toolbar; keep the gantt horizontal scroll; relax `.full-content`/`.single-content` for mobile
- [x] 2.4 Mark the drawer upgrade path with a `ponytail:` comment

## 3. Verify

- [x] 3.1 `bun run check` green (lint + tests + typecheck)
- [x] 3.2 Playwright: journal at 375px shows stacked panels + page scroll; desktop width still 3 columns
