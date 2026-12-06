## 1. Table and routes

- [x] 1.1 `aliases` on rows (Statistics: `/statistics`, `/stat`; Shows: `/show`); `pages.test.ts` uniqueness / shape checks
- [x] 1.2 `App.tsx`: alias routes with a `redirect` loader keeping search + hash; test with a memory router
- [x] 1.3 `canonicalPath(pathname)` (from `matchPage`) + idempotence tests

## 2. Spelling fix

- [x] 2.1 `CanonicalPath` in the layout route (replace, keeps search / hash / state); DOM test
- [x] 2.2 `useScrollRestoration`: a spelling-only replace keeps the scroll; test

## 3. Verify & docs

- [x] 3.1 lint, `tsc -b`, the touched files' tests, `App.test.tsx`; e2e `not-found`, `shell` (alias + spelling cases), `e2e:subpath` — verified 2026-12-06 (0.4.218 targeted unit + e2e incl. `e2e:subpath`; 0.4.219 rerun, lint + `tsc -b` green after the `KeptPage.tsx` lint fix)
- [x] 3.2 README (if user-facing), `docs/Claude_History.md`, `CHANGELOG.md`, `docs/features.txt` header, `docs/BUG_BACKLOG.md` + `docs/IDEAS.md` "Last updated"; `docs/IDEAS.md` (remove P3 "Aliases and canonical URLs"); version 0.4.214
