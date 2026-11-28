## 1. Logic

- [x] 1.1 `src/utils/picker.ts`: `pickerCandidates(data, { mode, genres })`, `pickerWeight(s, mean)`, `pickWeighted(cands, random, exclude)`
- [x] 1.2 `picker.test.ts`: completed excluded; mode / genre narrowing; stub RNG picks expected show; higher rating → larger weight; unknown rating = mean; exclude honored when > 1 candidate, ignored when 1; empty pool → `null`

## 2. UI

- [x] 2.1 Shortcut suspension counter (`useShortcutsSuspended`) generalized from the help-open store; `ShortcutsHelp` uses it
- [x] 2.2 `src/pages/dashboard/WatchPicker.tsx`: `Modal` (`destroyOnHidden`), suggestion card (`PosterThumb`, `formatRating`, progress, `formatRuntime(minutesLeft)`), mode `Segmented` (`id="picker-mode"`), genre chips (`CheckableTag`), Pick again, Open show, empty state + Clear
- [x] 2.3 Dashboard button "What should I watch?" opening it

## 3. Tests

- [x] 3.1 e2e (`dashboard`): open → suggestion is not completed; Pick again changes the show (pool > 1); Continue + genre → matching show; Open show → detail page; Escape closes and focus returns; `g s` does nothing while open; all-completed fixture → empty message (via a route-served CSV variant)

## 4. Verify & docs

- [x] 4.1 `npm run lint`, `npm test`, `npm run build`, `npm run e2e`
- [x] 4.2 `CLAUDE.md` (Keyboard shortcuts: suspension counter; Tests), `IDEAS.md` (→ Completed), `CHANGELOG.md`, `features.txt`, README, version bump
