## Decisions

- **Types** (in `useTvDataContext` next to `DataSource`):
  `SitePhase = 'booting' | 'cached-checking' | 'fresh' | 'failed' | 'stale'` (`stale` = saved copy shown, check failed — today's `revalidateFailed`); `LocalPhase = 'opening' | 'ready' | 'following' | 'needs-permission'`. `DataSource = { kind: 'site'; phase: SitePhase } | { kind: 'local'; phase: LocalPhase; name; size; openedAt } | { kind: 'demo'; phase: 'ready' }`. `follow` becomes derived (`following` → `active`, `needs-permission`, `ready` → `none`) and kept on the public value for compatibility, then callers migrated in the same change.
- **`transition(source, event): DataSource`** pure in `src/data/sourcePhase.ts`; events: `boot-cached`, `check-ok`, `check-failed`, `load-ok`, `load-failed`, `open-start`, `open-ok`, `follow-lost`, `permission-needed`, `reconnected`. Invalid pairs return the input unchanged and are listed in the test table (exhaustive `switch` with `never`).
- **Snapshot derivation**: `loading` = site `booting` (and a full refetch), `error` stays a field (it carries the `TvDataError`), `revalidateFailed` = site `stale`. `opening` stays a separate field: an open in flight doesn't change the current source until it publishes (the current source keeps its phase).
- **Meta identity**: `source` changes on phase changes; `META_FIELD` unchanged otherwise.
- **Type tests**: `{ kind: 'local', phase: 'stale' }` must not compile (`types.test.ts`).

## Risks / Trade-offs

- [Wide type change] → derived compatibility fields first, callers migrated, then derived fields that nobody reads removed.
- [Behavior drift] → model test + full store suite + `App.test.tsx`.
