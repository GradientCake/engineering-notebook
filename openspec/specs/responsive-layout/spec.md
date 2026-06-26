# responsive-layout Specification

## Purpose
TBD - created by archiving change add-responsive-layout. Update Purpose after archive.
## Requirements
### Requirement: Mobile reflow of the layout

Below a mobile breakpoint (max-width 768px) the UI SHALL remain usable on a narrow
viewport: the three-panel layout collapses to a single vertical column in source
order (index → entry list → detail) and the page scrolls vertically. Above the
breakpoint the multi-column desktop layout is unchanged.

#### Scenario: Panels stack on a narrow viewport

- **WHEN** the viewport width is at most 768px on a three-panel page
- **THEN** the panels render in one column (index above list above detail)
- **AND** the page scrolls vertically to reach content below the fold

#### Scenario: Desktop layout preserved

- **WHEN** the viewport is wider than 768px
- **THEN** the index, entry-list, and detail panels render side by side as before

### Requirement: Reflowing chrome

The top bar SHALL remain usable when it cannot fit on one line at narrow widths
(wrap rather than overflow or clip), and the search field SHALL flex rather than hold
a fixed width. The calendar toolbar SHALL likewise wrap; the calendar grid keeps its
horizontal scroll.

#### Scenario: Top bar wraps instead of clipping

- **WHEN** the viewport is too narrow for the top bar on one line
- **THEN** its items wrap to a second line and the search field shrinks to fit
- **AND** no top-bar control is clipped or pushed off-screen

