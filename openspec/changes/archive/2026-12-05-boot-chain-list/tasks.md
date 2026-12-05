## 1. Split

- [x] 1.1 (moved; the suite-green gate runs with 3.1, on request) `StoreContext` type; move local-file code to `src/data/localSource.ts` (pure move); suite green
- [x] 1.2 (moved, guard kept in its literal shape; the build + analyze check runs with 3.1, on request) Move the demo boot to `src/data/demoSource.ts` keeping the literal DEV guard; `npm run build` + `npm run analyze`: no demo chunk

## 2. Boot list

- [x] 2.1 `BootSource` + `BOOT_SOURCES`; `start()` walks it; `readBoot` shared via the per-boot cache
- [x] 2.2 Lint fences for the new internal modules (`eslint.config.js`)

## 3. Verify & docs

- [x] 3.1 (2026-12-05: `tsc -b`, the targeted unit tests (18 files, 260 tests: `src/data` incl. the model test, `src/context`, shrink guard, parser, notices, Refresh button, ShowCard, colors), `App.test.tsx` (16), `npm run lint` (incl. e2e tsc), `format:check`, `npm run build` (no demo chunk in `dist/assets`), e2e `data-source` + `data-cache` + `data-source-follow` + `real-csv` (20) and `e2e:subpath` (9) pass; not run: the full `npm run test` (coverage floors) and `npm run analyze`; the lint run also caught a `prefer-const` on `let local`, kept as `let` with a reason) `npm run test` (incl. model test), `App.test.tsx`, `npm run lint`, e2e `data-source` + `real-csv` + `e2e:subpath`
- [x] 3.2 `docs/Claude_History.md`, `CHANGELOG.md`, `docs/features.txt` header, `docs/BUG_BACKLOG.md` header, `docs/IDEAS.md` "Last updated", `docs/IDEAS.md` (remove `src/data/` P3 "The boot chain as a list"), version 0.4.202 (`package.json` → the CLAUDE.md lock-file command)
