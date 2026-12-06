## 1. Table

- [x] 1.1 `PAGES`: `parent` (Show Detail → `'shows'`) and `title` (string, default `nav.label`; Show Detail's function); types + `pages.test.ts` (every non-nav row has a parent or a title; a parent is a nav page)
- [x] 1.2 `src/routes/matchPage.ts` (`matchPage`, `pathOf`, `navKeyFor`) + tests (root, `/shows`, `/shows/12`, `/Stats/`, unknown)

## 2. Consumers

- [x] 2.1 `pageTitleFor({ match, data, loading })` reads the row's title; tests updated (same titles as before)
- [x] 2.2 `AppLayout`: one `matchPage`, `selectedKey = navKeyFor`; drop `isShowDetail` / the literal
- [x] 2.3 `ShowDetailPage` Back fallback and every `useMatch('/shows/:id')` read the table

## 3. Verify & docs

- [x] 3.1 lint, `tsc -b`, the touched files' tests, `App.test.tsx`; e2e `shell` + `show-detail` (titles, selection, Back) — verified 2026-12-06 (0.4.218 targeted unit + e2e incl. `e2e:subpath`; 0.4.219 rerun, lint + `tsc -b` green after the `KeptPage.tsx` lint fix)
- [x] 3.2 README (if user-facing), `docs/Claude_History.md`, `CHANGELOG.md`, `docs/features.txt` header, `docs/BUG_BACKLOG.md` + `docs/IDEAS.md` "Last updated"; `CLAUDE.md` rule ("page relations / titles come from `PAGES`"); `docs/IDEAS.md` (remove `src/routes/` P1 "Parent and title"); version 0.4.210 (`package.json` → the CLAUDE.md lock-file command)
