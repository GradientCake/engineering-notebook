## Context

`.msg-label` (`layout.ts`) is `position: absolute; left: -84px; width: 72px` inside a
`.transcript` with `padding-left: 88px`. With no overflow containment, label text
wider than 72px (a long username from `inferUserDisplayName`) escapes the box and
lands on the message body. Body text has no `overflow-wrap`, so long unbroken tokens
can overflow horizontally too.

## Goals / Non-Goals

**Goals:** label contained in its gutter; long body content wraps; CSS-only.

**Non-Goals:** no markup restructure (e.g. moving the label inline); no change to how
names are inferred; keeping the gutter layout on desktop.

## Decisions

- **`overflow-wrap: break-word`, not truncation.** Wrapping keeps the full name
  readable (on two lines in the gutter if needed); truncation+tooltip would hide it.
  `break-word` breaks an over-long token only when it would otherwise overflow — the
  minimal containment that fixes the root cause (the label can no longer leave its box).
- **CSS-only.** The label could be moved inline above each message (nicer on mobile),
  but that's a markup change for a problem three CSS properties solve. `ponytail:`
  inline-label is the upgrade path if the gutter ever stops earning its place.

## Risks / Trade-offs

- **A wrapped 2-line label is slightly taller than the first body line** → cosmetic,
  acceptable; the label sits in the gutter and doesn't affect body flow.
- **Verification isn't a unit test** → assert the rule ships, and verify the real
  geometry with Playwright (label right edge ≤ body left edge) using the actual
  username on this machine.
