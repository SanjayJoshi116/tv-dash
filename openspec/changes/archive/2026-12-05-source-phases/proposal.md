## Why

`loading`, `error`, `opening`, the internal `fromCache` and `revalidateFailed` (site only) can combine in ways that mean nothing (a local source with `revalidateFailed`). With the boot list in place (0.4.202) and new sources next (0.4.205), one phase per source kind makes impossible combinations unrepresentable and the transitions a table to test. 8 of 13 changes for `docs/IDEAS.md` → `src/data/`.

## What Changes

- `DataSource` carries a discriminated `phase`: site `booting` / `cached-checking` / `fresh` / `failed`; local `opening` / `ready` / `following` / `needs-permission`; demo `ready`.
- Transitions go through one `transition(source, event)` table, unit-tested exhaustively; `fromCache` and `revalidateFailed` become derived from the phase.
- The public snapshot (`status`, `revalidateFailed`, `opening`, `source.follow`) is derived from it, so pages and the shell see no change. Refactor only.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
<!-- none (refactor; skip_specs) -->

## Impact

- `useTvDataContext` types (`DataSource`), `tvDataStore.ts` + `localSource.ts`, `src/data/sourcePhase.ts` (table), `types.test.ts` (impossible combinations must not compile).
- Docs: `docs/Claude_History.md`, `CHANGELOG.md`, `docs/features.txt` header, `docs/BUG_BACKLOG.md` header, `docs/IDEAS.md` "Last updated", `docs/IDEAS.md` (remove `src/data/` P3 "Phases instead of flags"), version 0.4.204 (`package.json` → the CLAUDE.md lock-file command).
