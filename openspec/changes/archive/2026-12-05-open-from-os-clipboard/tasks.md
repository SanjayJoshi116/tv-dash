## 1. Paste

- [x] 1.1 Paste + text drop → `File('Pasted CSV.csv')` → `openFile`; source shows "Pasted CSV"; DOM test; e2e paste case (`TEST_CSV`)

## 2. OS open

- [x] 2.1 Manifest `file_handlers` (base-path aware); `e2e:pwa` + `e2e:subpath` assert it
- [x] 2.2 `src/data/launchSource.ts`: consumer in `main.tsx`, boot source before the remembered file, later launches → `openFile`; tests with a fake `launchQueue`

## 3. Verify & docs

- [x] 3.1 (skipped 2026-12-05 by decision: the installed app isn't used; the store side is unit-tested with a fake launch queue, the manifest entry by `e2e/pwa.spec.ts`) Manual check: installed PWA, "Open with" a CSV (note result in CHANGELOG)
- [x] 3.2 (verified 2026-12-05 with 0.4.209 — see CHANGELOG) `npm run lint`, `npm run test`, targeted e2e
- [x] 3.3 README, `docs/Claude_History.md`, `CHANGELOG.md`, `docs/features.txt` header, `docs/BUG_BACKLOG.md` header, `docs/IDEAS.md` "Last updated", `docs/IDEAS.md` (remove `src/data/` P2 "Open from the OS and from the clipboard"), version 0.4.205 (`package.json` → the CLAUDE.md lock-file command)

## Notes from apply

- Manifest action is `./?launch=file`, relative like the icons (it resolves under the base; the design's `BASE_PATH` isn't available in the static manifest config). The query lets boot know a launch is coming: Chromium may deliver `launchQueue` params after boot reaches the launch source, and without it a normal start couldn't tell "no launch" from "not yet". `start()` removes it before React renders; boot waits up to `TIMING.launchWait` (3 s).
- The consumer is set in the store's `start()` (inside `src/data`, which `main.tsx` calls before rendering) rather than in `main.tsx` itself: the launch module is lint-fenced to `src/data`.
- Paste listens on `window` while the Data panel is open (the popover's trigger keeps focus, so a listener on the panel element would miss Ctrl+V); a paste into a text field is ignored. A copied CSV *file* pastes too. Text drops skip drags that started in the page.
- The pasted file is named `Pasted CSV` (no extension; `isCsvFile` accepts it by its `text/csv` type), so the source and the toasts read "Pasted CSV".
- `waitUnlessAborted` moved to `utils/retry.ts` for reuse.
