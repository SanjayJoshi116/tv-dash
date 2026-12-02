## 1. a11y

- [x] 1.1 `a11y.ts`: `activateOnKey(fn)` → `{ onKeyDown, onKeyUp }` (Enter no repeat; Space on release, keydown prevents default)
- [x] 1.2 `a11y.test.ts` (`// @vitest-environment jsdom`, `fireEvent` on a `role="button"` div): Enter once, repeated Enter ignored, Space fires on keyup only, Space keydown default prevented, other keys ignored

## 2. Verify & docs

- [x] 2.1 `npm run lint`, `npm test`
- [x] 2.2 `CLAUDE.md` Components rule (spread `activateOnKey(fn)`), `Claude_History.md`, `IDEAS.md` (remove Utils P2 "`activateOnKey` ignores auto-repeat"), `CHANGELOG.md`, `features.txt`, `BUG_BACKLOG.md` header, version 0.4.114
