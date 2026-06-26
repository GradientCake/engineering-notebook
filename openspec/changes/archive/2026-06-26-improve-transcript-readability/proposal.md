## Why

After the theme + wrap work, the journal transcript has three problems: (1) in dark
mode the native scrollbars render with bright light tracks (themes never declared
`color-scheme`); (2) speaker names are forced to wrap inside a narrow fixed gutter
even when they'd fit on a line, and a wrapped absolute-positioned label can overlap
the next message; (3) it's hard to tell your turn from Claude's at a glance.

## What Changes

- Add `color-scheme: light`/`dark` to the theme blocks so native scrollbars and form
  controls match the theme (fixes the bright scrollbars in dark mode).
- Re-render the transcript as **stacked chat blocks**: each turn is a block with the
  speaker name + time on their own line (`.msg-meta`) above the message body, so names
  size to fit and wrap only when genuinely too long, and labels are in normal flow
  (they can't overlap the next turn).
- **Band by role**: your turns get a subtle surface tint, Claude's stay plain — clear
  delineation between speakers.
- Simplify `renderConversation`: the timestamp moves to the meta line (drops the
  insert-time-into-body logic).

## Capabilities

### Modified Capabilities
- `transcript-rendering`: ADD turn-delineation + label-layout behavior (stacked
  blocks, role banding, names fit-then-wrap, no label overlap).
- `ui-theming`: ADD that native UI (scrollbars/form controls) matches the active theme.

## Impact

- `src/web/views/conversation.ts` — new per-turn markup; simpler (time in meta).
- `src/web/views/layout.ts` — transcript CSS replaced with stacked-block + banding
  rules; `color-scheme` added to both themes.
- `src/web/views/conversation.test.ts` — updated to the new markup; `server.test.ts`
  transcript assertion still holds (`overflow-wrap` stays on the body).
- CSS + markup only; `bun run check` stays green.
