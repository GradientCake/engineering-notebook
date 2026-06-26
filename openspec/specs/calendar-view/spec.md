# calendar-view Specification

## Purpose
TBD - created by archiving change resizable-calendar-column. Update Purpose after archive.
## Requirements
### Requirement: Readable, resizable project-name column

The calendar Gantt's project-name column SHALL be wide enough to show typical names by
default and MUST expose the full name when truncated (via a hover tooltip). The column
width SHALL be user-adjustable by dragging its divider, and the chosen width MUST
persist across navigation and reloads.

#### Scenario: Long name is readable

- **WHEN** a project name is longer than the column width
- **THEN** it is truncated visually but its full value is available on hover (a
  `title` tooltip)

#### Scenario: Column is resizable and persists

- **WHEN** the user drags the column divider
- **THEN** the name column resizes to the dragged width (within sensible bounds)
- **AND** that width is retained on subsequent calendar navigation and page reloads

