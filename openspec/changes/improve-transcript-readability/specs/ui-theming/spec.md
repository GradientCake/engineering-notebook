## ADDED Requirements

### Requirement: Native UI matches the active theme

The UI SHALL declare `color-scheme` per theme so the browser renders native chrome
(scrollbars, form controls) to match — light in the light theme, dark in the dark
theme. Native scrollbars MUST NOT render with a light track while the dark theme is
active.

#### Scenario: Dark theme has dark scrollbars

- **WHEN** the dark theme is active and a scrollable region is shown
- **THEN** the native scrollbar renders dark (no bright/light track)
