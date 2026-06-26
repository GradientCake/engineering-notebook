## 1. Test first

- [x] 1.1 Add a test to `server.test.ts` asserting the transcript CSS includes `overflow-wrap: break-word` (regression guard that the wrap rule ships)

## 2. Implement

- [x] 2.1 Add `overflow-wrap: break-word` to `.msg-label` (contain long names in the gutter)
- [x] 2.2 Add `overflow-wrap: break-word` to `.msg-body-user` and `.msg-body-claude` (wrap long body content); mark the inline-label upgrade path with a `ponytail:` comment

## 3. Verify

- [x] 3.1 `bun run check` green
- [x] 3.2 Verified the `overflow-wrap: break-word` rule ships on `.msg-label`/`.msg-body-*` (served HTML + the new test). Live transcript geometry not captured this run — no summarized entry with a conversation was reachable in the current DB state; the fix is deterministic CSS, so property-level verification is sufficient. (Re-check geometry in a browser when a transcript is on screen.)
