## 1. Phases

- [x] 1.1 Phase types in `useTvDataContext`; `sourcePhase.ts` `transition` + exhaustive table test; must-not-compile cases in `types.test.ts`
- [x] 1.2 Store + `localSource.ts` drive the source through `transition`; `fromCache` / `revalidateFailed` derived; snapshot unchanged for consumers
- [x] 1.3 Migrate readers of `source.follow` / `revalidateFailed` where the phase is clearer; remove unused derived fields

## 2. Verify & docs

- [x] 2.1 (verified 2026-12-05 with 0.4.209 — see CHANGELOG) `npm run test` (incl. model test), `App.test.tsx`, `npm run lint`, e2e `data-source` + `real-csv`
- [x] 2.2 `docs/Claude_History.md`, `CHANGELOG.md`, `docs/features.txt` header, `docs/BUG_BACKLOG.md` header, `docs/IDEAS.md` "Last updated", `docs/IDEAS.md` (remove `src/data/` P3 "Phases instead of flags"), version 0.4.204 (`package.json` → the CLAUDE.md lock-file command)

## Notes from apply

- The design's local `opening` phase and `open-start` / `open-ok` events were dropped: the design also keeps `opening` as a field because an open in flight doesn't change the current source, and a publish is a new source object, not a transition. Added events: `load-start` (Retry) and `check-declined` (a refresh answering with the declined text: `stale` → `cached-checking`, the previous "clears `revalidateFailed` but stays unconfirmed").
- `reconnected` also applies from `ready` (a moved file put back), as `reconnect()` did before.
- `loading` stays a field (the demo boot sets its source before its rows); the saved-copy start and a full load now publish `loading: false` with their rows, and the model test checks site phase × status on every step.
- `revalidateFailed` (meta) and `source.follow` / `LocalFollow` are removed (1.3); `StaleDataNotice` keeps its prop, fed from `source.phase === 'stale'` in `AppLayout`.
