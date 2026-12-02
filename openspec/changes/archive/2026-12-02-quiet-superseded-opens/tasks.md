## 1. Superseded result

- [x] 1.1 `OpenFileResult` gains `{ ok: false; superseded: true; name }`; `openFile` returns it for "dashboard closed" and "another source chosen"; `refreshLocal` maps an overtaken open to `{ kind: 'skipped' }`; grep every `OpenFileResult` / `.reason` consumer
- [x] 1.2 `announceOpen` returns without a toast for a superseded result; unit test (stub `MessageInstance`: no `error` / `success` call; failures still `error`)
- [x] 1.3 `useTvDataSource.test.ts`: the two overtaken-open tests expect the superseded result; a `refreshLocal` overtaken by `switchToSiteData` → `skipped`

## 2. Deterministic write-order test

- [x] 2.1 New `src/hooks/useTvDataSource.localQueue.test.ts` with a partial `vi.mock` of `../utils/csvCache` holding `writeLocalSource`; open → switch back → release → `readLocalSource()` null
- [x] 2.2 Confirm it fails with `queueLocal` bypassed (confirmed 2026-12-02: fails without the queue, passes with it; weaker test kept as the plain-IDB smoke check) (temporary local edit, reverted), then remove the weaker duplicate from `useTvDataSource.test.ts` or keep it as the plain-IDB smoke check

## 3. Verify & docs

- [x] 3.1 `npm run lint`, `npm test`, `npm run build`, `npm run e2e` (`data-source*.spec.ts` unchanged) — done 2026-12-02: lint + build clean, 1268 unit, 321 e2e, 5 PWA, 9 sub-path
- [x] 3.2 `CLAUDE.md` (data sources: superseded result), `IDEAS.md` (remove both P2 ideas), `CHANGELOG.md`, `features.txt`, version 0.4.81
