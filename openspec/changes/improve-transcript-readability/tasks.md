## 1. Tests first

- [x] 1.1 Update `conversation.test.ts` to the new markup: each turn carries a role class (`msg-user`/`msg-claude`), label+time live in a `.msg-meta` line, body in `.msg-body`; keep the merge/speaker-change/remap assertions valid

## 2. Implement

- [x] 2.1 Rewrite the `renderConversation` per-turn markup: `.msg.msg-{role}` > `.msg-meta`(`.msg-label` + `.msg-time`) + `.msg-body`; drop the insert-time-into-body logic
- [x] 2.2 Replace the transcript CSS in `layout.ts`: stacked blocks, role banding (user = `var(--surface)`, claude plain), `.msg-meta`/`.msg-label`/`.msg-time`/`.msg-body` rules; keep `overflow-wrap: break-word` on the body
- [x] 2.3 Add `color-scheme: light` to `:root` and `color-scheme: dark` to `[data-theme="dark"]`

## 3. Verify

- [x] 3.1 `bun run check` green (lint + tests + typecheck)
- [x] 3.2 Playwright on a real transcript (`/session/<id>` from the DB): turns are banded by role, names sit on their own line without overlap, and the dark-theme scrollbar is dark
