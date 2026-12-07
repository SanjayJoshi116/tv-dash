## Why

"What should I watch?" weighs only rating and favorites, so on a short evening it happily suggests starting a 10-season drama with hour-long episodes. Every row has Total / Episodes Watched and about half of the real library (84 / 161) has an episode runtime, enough to prefer shows that fit the time the user has.

## What Changes

- A time control in the picker: Any time (default) · 30 min · 1 hour · An evening (3 hours), kept for the open dialog only (like the mode), never saved
- With a budget set, shows whose episode runtime fits it are more likely than shows whose runtime doesn't; a show with an unknown runtime sits between (never excluded); among fitting shows, one that can be finished within the budget is more likely still
- Changing the budget draws a new suggestion, like the other restrictions; the suggestion keeps showing its remaining time
- Nothing is excluded by the budget, so it never makes the pool empty and adds no "nothing to suggest" case

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `watch-picker`: new requirement "Time budget"

## Impact

- `src/utils/picker.ts`: `PickerOptions.budget`, a `budgetWeight` factor folded into `pickerWeight` (+ `picker.test.ts`)
- `src/pages/dashboard/WatchPicker.tsx`: a `Segmented` (`id="picker-budget"`) under the mode control; `restrict` on change
- e2e `dashboard.spec.ts` picker case; README / `features.txt`
