## Context

`start()` (lines 351–430 at 0.4.195) inlines the demo import, `readBoot` (one IndexedDB transaction returning the local record and, without one, the saved site copy), the local publish + permission check, and the fallback to `startSite`.

## Decisions

- **`BootSource = { id: string; tryBoot(ctx: StoreContext, signal: AbortSignal): Promise<boolean> }`**; `BOOT_SOURCES = [demoBoot, localBoot, siteBoot]`. `siteBoot` always publishes or errors (returns true). The walk checks `signal.aborted` after each await (the one idiom).
- **Shared reads**: `readBoot` stays one transaction — `localBoot` runs it and leaves `boot.site` on a per-boot `ctx.bootCache` that `siteBoot` consumes (falls back to `readCachedCsv` when absent, as today after an unreadable local record).
- **Demo guard**: `demoBoot.tryBoot` keeps the literal `import.meta.env.DEV && …` at its `if` (Vite only drops the chunk on a literal). Verify with `npm run build` + `npm run analyze` that no demo chunk ships.
- **`StoreContext`** is internal (not exported from the package surface; lint-fenced like `createTvDataStore`): `fields()`, `set`, `publish`, `apply`, `chooseSource`, `changeSource`, `track`, `queueLocal`, `epochSignal()`, `resource`.
- **Order of work**: move code first with no edits (diff is pure moves), then introduce the list — two commits' worth of steps, each suite-green.

## Risks / Trade-offs

- [Subtle ordering change in boot] → the model test + existing boot tests; `App.test.tsx` run around the refactor (CLAUDE.md).
- [Indirection cost] → kept to one context object; no classes.

## Notes from apply (0.4.202)

- Done as one step, not "pure moves first, then the list" (two commits' worth): with tests on hold there was no suite run to separate them by. The moved code is unchanged apart from going through the context (`ctx.set`, `ctx.epochSignal()`, `ctx.markReplacement(…)` for `nextIsReplacement`, `ctx.held()`).
- `BootSource.tryBoot` gets a `BootContext` (the `StoreContext` + the boot's `run` + `local` + `startSite`), not the bare `StoreContext`: the remembered-file boot needs the local module, the site boot `startSite`, and both share `run` (`readBoot`'s saved copy and its timer) — the design's per-boot `ctx.bootCache`.
- Ownership: the local module holds `handle`, `lastModified`, `rejectedModified`, the newest open's controller and the observer; the store keeps the published fields, `held` / `rejectedText`, `savedTextAt`, the epoch, the queue and the channel. `chooseSource()` calls `local.resetRejected()`; "Keep current" on a held re-read calls `local.rejectHeld(file)`; accepting another tab's file uses `local.keepHandle()` to put the handle back if nothing loads.
- `demoSource.ts` keeps the `if (import.meta.env.DEV && …) { … return true } return false` shape (an inverted early return would leave the dynamic import reachable for the bundler); the no-demo-chunk check is part of 3.1.
- Lint fence: one `no-restricted-imports` pattern matching `…/data/(storeContext|localSource|demoSource|bootSources)` — imports from inside `src/data` (`./localSource`) don't match, so no separate block for the folder.
- No circular runtime import: `bootSources.ts` imports `localBoot` / `demoBoot`; those import only types from it.

