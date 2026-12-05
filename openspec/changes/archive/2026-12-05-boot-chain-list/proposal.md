## Why

`start()` hard-codes demo → remembered file → site in one 80-line function, and `tvDataStore.ts` is 662 lines (more after 0.4.197–0.4.201). The next changes add sources (paste, OS open); they should plug in without touching the others. 7 of 13 changes for `docs/IDEAS.md` → `src/data/`.

## What Changes

- Boot becomes an ordered list of boot sources, each `tryBoot(ctx, signal) → Promise<boolean>` (published?); `start()` walks the list until one publishes.
- The local-file code (open, follow, re-read, reconnect, observer, remembered-file queue) moves to its own module (`src/data/localSource.ts`), the demo boot to `src/data/demoSource.ts`, keeping the demo's inline `import.meta.env.DEV` guard so production builds still drop the demo chunk.
- Refactor only: no behavior change; the model test from `store-race-model-tests` and the existing suite are the gate.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
<!-- none (refactor; skip_specs) -->

## Impact

- `src/data/tvDataStore.ts` split; a shared internal `StoreContext` (set / publish / chooseSource / track / queueLocal / epoch access) passed to the modules. Public API (`TvDataStore`, `getAppTvDataStore`, `TestableTvDataStore`) unchanged; lint fences updated if paths change.
- Docs: `docs/Claude_History.md`, `CHANGELOG.md`, `docs/features.txt` header, `docs/BUG_BACKLOG.md` header, `docs/IDEAS.md` "Last updated", `docs/IDEAS.md` (remove `src/data/` P3 "The boot chain as a list"), version 0.4.202 (`package.json` → the CLAUDE.md lock-file command).
