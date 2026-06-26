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

### Requirement: Turn delineation and label layout

The transcript SHALL render each speaker turn as a distinct block with the speaker
name and time on their own line above the message body. Turns SHALL be visually
distinguished by role (the user's turns and the assistant's turns are clearly
differentiated, e.g. by a background band). A speaker name SHALL occupy its own line
so it sizes to fit and wraps only when too long for the available width, and a name
MUST NOT overlap an adjacent turn.

#### Scenario: User and assistant turns are distinguishable

- **WHEN** a transcript with both user and assistant messages is rendered
- **THEN** each turn is a block carrying its role (user vs assistant)
- **AND** the two roles are visually differentiated (e.g. role-based background)

#### Scenario: Speaker name on its own line, no overlap

- **WHEN** a turn is rendered
- **THEN** the speaker name and time appear on a line above the message body
- **AND** the name does not overlap the body or the adjacent turn, wrapping only if it
  exceeds the available width

