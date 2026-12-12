## Why

Four behaviors fixed in 0.4.241 are held only by code, `docs/Claude_History.md` and the local `e2e:visual` baselines (win32; CI doesn't run them). Two have no spec: an imported export counting as the last backup, and the phone layouts (the picker's short time labels, the compact Dashboard tiles). Three have no unit test: the phone picker labels, the compact tiles and the show card's rating badge position. The badge bug went unnoticed from 0.4.5x to 0.4.241. A later change can quietly undo any of them. (The status-color distance rule from the same release is already in `semantic-colors`, "Different meanings never share a color on one screen", so it's out of scope.)

## What Changes

- Spec the import-as-backup rule and the two phone layouts.
- Add unit tests: the picker's time control on a phone, compact Dashboard tiles on a phone, and the show card's rating badge in the top-right corner.
- Add a lint fence: no `style` on an antd `Badge` whose `count` is a custom element (antd hands that `style` to the count, which is how the badge lost its position).
- No app behavior change.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `personal-data`: new requirement, "An imported export counts as a backup".
- `watch-picker`: new requirement, "Time budget fits a phone".
- `stat-tiles`: new requirement, "Dashboard tiles fit a phone".

## Impact

- Specs: the three deltas above (ADDED requirements only).
- Tests: `src/pages/dashboard/WatchPicker.test.tsx`, `src/pages/DashboardPage.test.tsx`, a new `src/components/ShowCard.test.tsx`; `importedBackupTime` already has unit tests (`personal.test.ts`), so the import rule needs a spec, not a test.
- Lint: one `no-restricted-syntax` entry in `eslint.config.*`.
- No app code change.
