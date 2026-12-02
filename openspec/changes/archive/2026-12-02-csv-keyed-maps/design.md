## Context

`grep "Object.create(null)" src` (before this batch): 9 in `derive.ts`, 2 in `milestones.ts`, 3 in `personal.ts` (two are persisted shapes: `empty()` entries, `emptyNotes()`), 1 in `PersonalProvider.tsx` (notes state). `lookup()` users: `constants/ui.ts` (static), `dataError.ts` (static), `useHotkeys.ts` (binding tables), personal data (persisted), `derive.ts` (`LANGUAGE_NAMES`, gone after `intl-language-names`).

## Decisions

- **Convert only runtime, non-persisted maps** — persisted records go through `JSON.stringify` and IndexedDB as objects; switching them would need (de)serialization at every boundary for no safety gain (they're already null-proto + `lookup`).
- **Binding tables in `useHotkeys`** stay objects: keys come from code (`SHORTCUTS`), the lookup key from `KeyboardEvent.key` — `lookup` there guards event text, which is fine.
- **Tests:** each converted function gets a case with `constructor` / `__proto__` / `toString` keys.
- **CLAUDE.md rule** reworded rather than removed: the null-proto + `lookup` pattern is still the rule for persisted records.

## Risks / Trade-offs

- [Missing a site] → final grep for `Object.create(null)` and `Record<string, number>` counters in `src/utils`, listed in tasks.
