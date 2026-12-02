## 1. Size with the timing

- [x] 1.1 `PublishTiming` with `bytes`, supplied by the callers (`onLoaded` `text.length`, `apply` `csvSize(input)`, `openFile` `file.size`) — see design
- [x] 1.2 `publish` records with `timing.bytes`; `timing` required

## 2. Saved copy out of publish

- [x] 2.1 `saveSiteCopy(text, changed, validators, at)` with today's write / confirm branch; called from `onLoaded` after `publish`
- [x] 2.2 `publish(parsed, origin, at, timing)` — drop `input`, `csvSize`, `typeof`; update `apply` / `openFile` / `onLoaded` callers
- [x] 2.3 Existing saved-copy tests (new text → write, 304 / same text → confirmation, failed write → next confirmation rewrites) green unchanged; measure test checks `bytes` for a local Blob and a 304

## 3. Verify & docs

- [x] 3.1 `npm run lint`, `npm test`, `npm run build`, `npm run e2e` (data-cache)
- [x] 3.2 `Claude_History.md` (Data store / load timing), `IDEAS.md` (remove Hooks P3 "`publish` without input-type checks"), `CHANGELOG.md`, `features.txt`, version 0.4.99
