## 1. Token layer

- [x] 1.1 In `layout.ts`, define palette primitives (DataRobot cool neutrals, purple accent scale, status green/red/yellow) as CSS custom properties
- [x] 1.2 Define semantic role tokens mapped onto primitives: `--bg`, `--surface`, `--border`, `--border-subtle`, `--text`, `--text-secondary`, `--text-muted`, `--text-faint`, `--text-ghost`, `--accent`, `--accent-fg`, `--success`, `--warning`, `--danger`, `--link`, `--mark`, `--ring`
- [x] 1.3 Set `--font-sans` to a `system-ui`-based stack and `--font-mono` to a `ui-monospace`-based stack; remove the Georgia serif variable and its usages
- [x] 1.4 Replace remaining hardcoded colors with tokens: search highlight (`mark`), connection/sync status colors, danger hover

## 2. Brand re-skin (direction B)

- [x] 2.1 Apply cool neutral surfaces and purple accent to nav, links, tags, and selected/active states using background-tint or accent text (no side-stripe borders)
- [x] 2.2 Move headline styles from serif to the sans stack at appropriate weight
- [x] 2.3 Verify journal, projects, calendar, search, settings, and session views render correctly with the new tokens

## 3. Light / dark themes

- [x] 3.1 Keep `:root` as the light theme; add a `[data-theme="dark"]` block overriding only the semantic role tokens
- [x] 3.2 Tune dark token values to meet WCAG AA contrast on text and interactive states in both themes

## 4. Theme selection and persistence

- [x] 4.1 Add a theme toggle (sun/moon) control to the top bar, right of the settings gear
- [x] 4.2 Add an inline `<head>` script that applies `localStorage.theme` (falling back to `prefers-color-scheme`) by setting `data-theme` before first paint
- [x] 4.3 Wire the toggle to flip `data-theme` and write `localStorage` at runtime (no page reload); wrap storage access in try/catch so failures fall back to per-session toggling

## 5. Accessibility baseline

- [x] 5.1 Restore visible focus rings using `--ring`; remove the `outline: none` on inputs
- [x] 5.2 Add `aria-label`s to icon-only controls (theme toggle, settings gear, copy buttons)
- [x] 5.3 Add a `prefers-reduced-motion: reduce` guard that disables the pulse-fade animation

## 6. Tests and verification

- [x] 6.1 Extend `server.test.ts`: assert the theme toggle and inline head script render, and that both `:root` and `[data-theme="dark"]` token blocks are present
- [x] 6.2 Add/extend assertions that core pages still render without error after the re-skin
- [x] 6.3 Run `bun run check` (tests + typecheck) and confirm green
- [x] 6.4 Manually verify light/dark toggle, no-flash load, and system-preference fallback in the running app
