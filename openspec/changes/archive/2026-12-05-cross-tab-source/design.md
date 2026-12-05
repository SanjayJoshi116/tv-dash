## Context

The remembered local file and the saved site copy both live in IndexedDB `tvdash` (`csvCache.ts`). Notes already sync over a `BroadcastChannel` in `PersonalProvider`. Settings sync via `subscribeSetting`.

## Decisions

- **Messages** (`utils/dataChannel.ts`): `{ v: 1, type: 'local-opened', name, openedAt } | { v: 1, type: 'site-chosen' } | { v: 1, type: 'site-saved', savedAt }`, posted with a per-tab id; received messages validated with a hand-written guard (untrusted, like the notes channel). No-op where `BroadcastChannel` is undefined.
- **Post points**: after `rememberLocalFile` resolves `true` (`local-opened` — the other tab must be able to read it), after the `deleteLocalSource` of `switchToSiteData` (`site-chosen`), after `writeCachedCsv` resolves `true` (`site-saved`, per CLAUDE.md: a stored text only once the write resolved `true`).
- **Incoming `local-opened` / `site-chosen`** → meta `sourceOffer: { kind, name? } | null`; actions `acceptSourceOffer()` / `dismissSourceOffer()`. Accept for a file: `readBoot`'s local read path (re-used from boot) under a fresh `chooseSource()`; for the site: `switchToSiteData()` without deleting again (the record is already gone). A local tab receiving `site-chosen` keeps its in-memory data; its source shows "no longer remembered".
- **Incoming `site-saved`** while `source.kind === 'site'` and not loading → `readCachedCsv` and publish via the normal path with origin `cache` (epoch-checked); if its `savedAt` ≤ our `savedTextAt`, ignore.
- **Fake channel** moved to a shared fixture (CLAUDE.md: never re-declare fakes).

## Risks / Trade-offs

- [Tab B's own remembered file is gone after A switches] → stated in the offer copy; B's data stays until reload.
- [Message storms] → posts only on user choices / successful writes.

## Notes from apply (0.4.201)

- No per-tab id: a `BroadcastChannel` never delivers a message to the object that posted it, and each store opens its own (two stores in one test are two tabs).
- `site-chosen` offers the site's data only to a tab on a file (`{ kind: 'site', forgotten }`); a tab already on the site's data just drops a pending file offer (that file is gone). The local source type is unchanged — "no longer remembered" is said by the offer, not by the source.
- `local-opened` is posted for a user's open only, not for a followed file's re-read (which re-remembers the file): two tabs following different files would otherwise offer each other back and forth on every save.
- An adopted saved copy is published as origin `network`, not `cache` (the design said `cache`): it is the server's text, fetched moments ago by another tab, and `cache` would mark it unconfirmed (`fromCache` → a failed refresh would flag "may be out of date", and the next refresh would raise "New since your last visit"). It is not written again (that write would be announced back — a ping-pong between tabs); `savedTextAt` becomes its write time and the resource is seeded with it, so the next refresh is conditional on it.
- The shrink-guard part of `onLoaded` became `guardSite(loaded, adopted?)`, shared with the adoption; a held adopted text carries `adopted` so accepting it doesn't save it again.
- The boot's remembered-file load became `loadRemembered(local, signal, read)`, also used by accepting a file offer (which puts this tab's handle back if the file doesn't load).
- The store tests stub `BroadcastChannel` away by default (`beforeEach`) and the model test per run: Node has a real one, so stores in one test (or run) would hear each other.
- No new CLAUDE.md rule: it is at its 12 KB limit; the channel's contract (no CSV content, validated messages, posts after successful writes) is in `docs/Claude_History.md`.

