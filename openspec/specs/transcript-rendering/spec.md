# transcript-rendering Specification

## Purpose
TBD - created by archiving change fix-transcript-overlap. Update Purpose after archive.
## Requirements
### Requirement: Transcript stays within its bounds

The conversation transcript SHALL contain its content: a speaker label MUST stay
within its gutter (wrapping if longer than the gutter width) and MUST NOT overlap the
message body, and long unbroken strings in the message body MUST wrap rather than
overflow horizontally.

#### Scenario: Long speaker name does not overlap the body

- **WHEN** a message's speaker label is longer than the label gutter (e.g. a long OS
  username)
- **THEN** the label wraps within its gutter
- **AND** it does not overlap the message text to its right

#### Scenario: Long body content wraps

- **WHEN** a message body contains a long unbroken string (e.g. a URL or code token)
- **THEN** the string wraps within the message column
- **AND** does not cause horizontal overflow of the page

