## 1. Kept page

- [x] 1.1 `pageElement(row)` shared by the router and the kept tree
- [x] 1.2 `src/routes/KeptPage.tsx`: `<Activity>` + `<Routes location>`; keep / clear rules from `matchPage` + `parent`; unit tests of the rules
- [x] 1.3 `AppLayout`: render list routes through the kept tree when one is kept (no double mount); `KEEP_LIST_ALIVE` switch

## 2. Behavior

- [x] 2.1 `useScrollRestoration` restore on Back to the kept entry; test
- [x] 2.2 DOM test (memory router): filters + page kept, hidden Shows' hotkeys off, `g t` drops it
- [x] 2.3 e2e `show-detail` / `shows`: Back after scroll keeps the position and no skeleton; `]` then Back twice

## 3. Verify & docs

- [x] 3.1 lint, `tsc -b`, the touched files' tests, `App.test.tsx`; e2e `shows`, `show-detail`, `shows-url`; heap check (Chrome DevTools, 10 000-row file) noted in CHANGELOG — verified 2026-12-06 (0.4.218 targeted unit + e2e incl. `e2e:subpath`; 0.4.219 rerun, lint + `tsc -b` green after the `KeptPage.tsx` lint fix); heap check skipped by decision
- [x] 3.2 README (if user-facing), `docs/Claude_History.md`, `CHANGELOG.md`, `docs/features.txt` header, `docs/BUG_BACKLOG.md` + `docs/IDEAS.md` "Last updated"; `docs/IDEAS.md` (remove P2 "Keep the list alive behind Show Detail"); version 0.4.215
