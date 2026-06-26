# ui-theming Specification

## Purpose
TBD - created by archiving change add-datarobot-theme. Update Purpose after archive.
## Requirements
### Requirement: Semantic design token layer

The web UI SHALL define all colors, fonts, and themeable values as CSS custom
properties organized into two tiers: palette primitives and semantic role tokens.
View modules MUST reference semantic role tokens (e.g. `--bg`, `--surface`,
`--text`, `--accent`, `--success`, `--mark`, `--ring`) rather than literal color
values. No rendered view may emit a hardcoded color where a semantic token exists.

#### Scenario: Views use tokens, not literal colors

- **WHEN** any page is rendered
- **THEN** its themeable colors resolve from semantic CSS custom properties
- **AND** no hardcoded hex color is emitted for backgrounds, text, borders,
  status, or the search highlight

### Requirement: DataRobot brand appearance

The UI SHALL present the DataRobot product visual direction: cool neutral
surfaces, a purple accent applied to active, selected, and link states, and the
system sans and mono font stacks. Accent emphasis MUST use background-tint or
text-color treatments, not decorative side-stripe / left-accent borders.

#### Scenario: Brand fonts use system stacks

- **WHEN** the page stylesheet is rendered
- **THEN** `--font-sans` resolves to a `system-ui`-based stack and `--font-mono`
  to a `ui-monospace`-based stack
- **AND** no external or bundled web font is requested

#### Scenario: Accent without side-stripe

- **WHEN** a navigation item or entry card is in the active/selected state
- **THEN** it is emphasized via accent text color and/or background tint
- **AND** it does not use a colored left/side border as the accent

### Requirement: Light and dark themes

The UI SHALL support a light theme (default) and a dark theme. The dark theme MUST
be expressed solely as overrides of the semantic role tokens under a
`[data-theme="dark"]` selector, leaving view markup unchanged. Both themes MUST
keep text and interactive states legible.

#### Scenario: Dark theme overrides tokens only

- **WHEN** the document element has `data-theme="dark"`
- **THEN** semantic role tokens resolve to their dark values
- **AND** the same markup renders with dark surfaces and light text

### Requirement: Theme selection and persistence

The UI SHALL provide a theme toggle control in the top bar. Selecting it MUST
switch the active theme, persist the choice to `localStorage`, and take effect
without a full page reload. On load, the stored choice MUST be applied before
first paint; when no choice is stored, the UI MUST follow the operating system's
`prefers-color-scheme`. Persistence failures MUST NOT break rendering.

#### Scenario: Toggle switches and persists

- **WHEN** the user activates the theme toggle
- **THEN** the active theme switches immediately without reloading the page
- **AND** the selection is saved to `localStorage`

#### Scenario: Stored theme applied without flash

- **WHEN** a page loads and a theme choice is stored
- **THEN** the stored theme is applied before first paint with no flash of the
  other theme

#### Scenario: System preference fallback

- **WHEN** a page loads and no theme choice is stored
- **THEN** the UI renders using the operating system `prefers-color-scheme`

#### Scenario: Storage unavailable

- **WHEN** `localStorage` cannot be read or written
- **THEN** the page still renders and the toggle still switches the theme for the
  current session

### Requirement: Accessibility baseline for themed controls

Interactive controls SHALL show a visible keyboard focus indicator using the
`--ring` token in both themes. Icon-only controls (theme toggle, settings, copy)
MUST expose an accessible label. Non-essential animation MUST be suppressed under
`prefers-reduced-motion`.

#### Scenario: Focus visible in both themes

- **WHEN** a user moves keyboard focus to an input or button
- **THEN** a visible focus ring is shown using the `--ring` token in light and
  dark themes

#### Scenario: Icon-only controls are labeled

- **WHEN** an icon-only control is rendered
- **THEN** it exposes an accessible name (e.g. `aria-label`)

#### Scenario: Reduced motion respected

- **WHEN** the user has `prefers-reduced-motion: reduce` set
- **THEN** the pulse-fade and other non-essential animations do not run

### Requirement: Native UI matches the active theme

The UI SHALL declare `color-scheme` per theme so the browser renders native chrome
(scrollbars, form controls) to match — light in the light theme, dark in the dark
theme. Native scrollbars MUST NOT render with a light track while the dark theme is
active.

#### Scenario: Dark theme has dark scrollbars

- **WHEN** the dark theme is active and a scrollable region is shown
- **THEN** the native scrollbar renders dark (no bright/light track)

