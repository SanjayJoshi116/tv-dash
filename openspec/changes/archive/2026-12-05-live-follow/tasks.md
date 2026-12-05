## 1. Observer

- [x] 1.1 `src/utils/fileObserver.ts` (detection, typed, null fallback) + tests with a fake `FileSystemObserver`
- [x] 1.2 Store `syncObserver()` tied to source / follow / dispose; debounced `refreshLocal`; epoch-checked callback; debounce constant
- [x] 1.3 `DataSourceButton` announces re-reads from `lastChange` (one path for visibility + observer)
- [x] 1.4 Store tests: change → one re-read; rapid changes → one; switch / permission loss / dispose stop observing; no observer → visibility path only

## 2. Verify & docs

- [x] 2.1 (2026-12-05: Playwright Chromium 159, real `FileSystemObserver` + an on-disk handle from a CDP file drop; generator `CsvStore` saves update the page with no tab switch — CHANGELOG 0.4.200) Manual check in Chromium with the generator saving a followed file (note result in CHANGELOG)
- [x] 2.2 (2026-12-05: full test suite, lint, format:check, build and targeted e2e pass) `npm run lint`, `npm run test`, e2e `data-source`
- [x] 2.3 README, `docs/Claude_History.md`, `CHANGELOG.md`, `docs/features.txt` header, `docs/BUG_BACKLOG.md` header, `docs/IDEAS.md` "Last updated", `docs/IDEAS.md` (remove `src/data/` P2 "Live follow"), version 0.4.200 (`package.json` → the CLAUDE.md lock-file command)
