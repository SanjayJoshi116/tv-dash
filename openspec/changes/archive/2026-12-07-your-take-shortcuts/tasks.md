## 1. Table & types

- [x] 1.1 `constants/shortcuts.ts`: `owner` on every `PAGE_SHORTCUTS.showDetail` item; add `f`, `1`–`5`, `n`; `ShowDetailShortcutKey<O>` by owner
- [x] 1.2 `WatchOrderNav.tsx`: map typed `Record<ShowDetailShortcutKey<'watchOrder'>, …>`
- [x] 1.3 `src/types/types.test.ts`: a handler map missing a `yourTake` / `watchOrder` key must not compile

## 2. Your take

- [x] 2.1 `PersonalCard.tsx`: `useHotkeys` with the `yourTake` map (favorite toggle, `myRating: 2 × n`, focus notes when `notesLoaded`); notes `ref`
- [x] 2.2 Toasts ("Favorite on" / "Favorite off" / "Rated n ★") through a `message.useMessage()` holder; durations from `constants/motion.ts` `TIMING`

## 3. Tests

- [x] 3.1 `PersonalCard` jsdom test: each key calls `onChange` as the mouse would; `n` focuses notes; `n` no-op while loading; `d` does nothing
- [x] 3.2 e2e `shortcuts.spec.ts`: cheat sheet lists the new keys under Show Detail; `personal.spec.ts`: `f` / `4` persist across a reload; typing in notes after `n` doesn't toggle favorite

## 4. Docs & ship

- [x] 4.1 Verify (targeted): shortcuts / types / PersonalCard tests, e2e `shortcuts.spec` + `personal.spec`; lint, `tsc -b`, format check
- [x] 4.2 README (shortcuts table), `docs/features.txt`, `CHANGELOG.md`, `docs/Claude_History.md` (owner split), `docs/IDEAS.md` (remove `showDetail/` P2 "Keys for Your take"; the `showDetail/` section closes; "Last updated"), `docs/BUG_BACKLOG.md` header, version bump (`package.json` → `npx -y npm@11 install`)
