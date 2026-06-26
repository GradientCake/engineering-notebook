## Context

`renderConversation` (`conversation.ts`) emits each turn as `.msg` with an
absolutely-positioned `.msg-label` in a fixed 88px left gutter and the time spliced
into the body. That gutter forces names to wrap and lets a wrapped label overlap the
next turn. The themes set tokens but never `color-scheme`, so the browser paints
native scrollbars light even in dark mode.

## Goals / Non-Goals

**Goals:** stacked, role-banded turn blocks; names on their own line (fit-then-wrap);
no label overlap; theme-matched native scrollbars. CSS + markup only.

**Non-Goals:** no change to parsing/merging/name inference; no markdown rendering
changes; no JS.

## Decisions

- **Stacked blocks over the gutter** (the user picked this): label+time on a
  `.msg-meta` line above `.msg-body`; `.msg` carries a role class (`msg-user` /
  `msg-claude`). In-flow layout structurally prevents the overlap; a full-width meta
  line lets names size to fit and wrap only when too long.
- **Role banding via the surface token.** User turns get `background: var(--surface)`
  with padding + radius; assistant turns stay plain. Token-driven, works in both
  themes, no banned side-stripe. Keep the per-role body text color (secondary vs muted)
  as a secondary cue.
- **`color-scheme` for native chrome** (rung 4: native platform feature). `:root {
  color-scheme: light }`, `[data-theme="dark"] { color-scheme: dark }` — fixes
  scrollbars and any form controls in one declaration; no custom `::-webkit-scrollbar`.
- **Simplify:** the timestamp moves to `.msg-meta`, dropping the
  insert-time-into-the-body string surgery.

## Risks / Trade-offs

- **Visual departure from the editorial gutter look** → intended; the user chose the
  chat-block treatment for clarity.
- **Banding contrast in light mode is subtle** (surface is near-white) → acceptable;
  the meta line + per-role body color reinforce it. Tune the tint if too faint.
- **Verification needs a rendered transcript** → reach one via `/session/<id>` using a
  real session id from the DB; screenshot light + dark to confirm banding + dark
  scrollbars.
