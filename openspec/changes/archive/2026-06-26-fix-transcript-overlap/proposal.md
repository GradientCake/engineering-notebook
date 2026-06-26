## Why

In the transcript, the speaker label (`.msg-label`) is an absolutely-positioned,
fixed-width (72px) gutter element with no overflow containment. A long OS username
(e.g. `caroline.sieger`) exceeds 72px and spills rightward over the message text.
Separately, long unbroken strings (URLs, code) in the message body can overflow
horizontally — the loose end flagged in the responsive review.

## What Changes

- Add `overflow-wrap: break-word` to `.msg-label` so a long speaker name wraps within
  its 72px gutter instead of overflowing into the message body (root cause: the label
  could escape its box).
- Add `overflow-wrap: break-word` to `.msg-body-user` and `.msg-body-claude` so long
  unbroken content wraps instead of overflowing horizontally (fixes the mobile/desktop
  overflow loose end).

CSS-only, in `layout.ts`. No markup or logic change.

## Capabilities

### New Capabilities
- `transcript-rendering`: the conversation transcript stays within its bounds —
  speaker labels don't overlap message text, and long content wraps rather than
  overflowing.

### Modified Capabilities
<!-- None. -->

## Impact

- `src/web/views/layout.ts` — three `overflow-wrap` additions.
- `src/web/server.test.ts` — thin assertion that the wrap rule ships; real fix
  verified with Playwright (label box stays within its gutter).
- No behavior change beyond CSS; `bun run check` stays green.
