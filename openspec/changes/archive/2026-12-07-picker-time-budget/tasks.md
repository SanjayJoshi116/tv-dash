## 1. Picker logic

- [x] 1.1 `PickerBudget` + `budget` in `PickerOptions` / `DEFAULT_PICKER_OPTIONS` (`'any'`); `budgetWeight(s, budget)` (fit ×4, unknown ×1, too long ×0.25, finishable fit ×2 more) folded into `pickerWeight` / `pickWeighted`
- [x] 1.2 `picker.test.ts`: `'any'` leaves every weight unchanged; the ordering fit > unknown > too long; finishable bonus; no weight is 0; `normalizePickerOptions` keeps the budget

## 2. Dialog

- [x] 2.1 `WatchPicker.tsx`: `Segmented` `id="picker-budget"` (options constant in `constants/labels.ts`), change → `restrict` (new draw); resets with the dialog
- [x] 2.2 Check the picker skeleton / layout on a phone width (the control fits under the mode control) (2026-12-07, 390 px: fits, no overflow; the "An evening" label is cut to "An eve…" — `docs/BUG_BACKLOG.md`)

## 3. Tests

- [x] 3.1 WatchPicker jsdom test (existing file if any): the control is present, defaults to Any time, a change draws again
- [x] 3.2 e2e `dashboard.spec.ts`: choose 30 min in the picker on `TEST_CSV`; the dialog still shows a suggestion

## 4. Docs & ship

- [x] 4.1 Verify (targeted): `picker.test.ts`, the WatchPicker test, e2e `dashboard.spec` picker cases; lint, `tsc -b`, format check
- [x] 4.2 README (picker line), `docs/features.txt`, `CHANGELOG.md`, `docs/Claude_History.md` (the weights and why not a filter), `docs/IDEAS.md` (remove `dashboard/` P2 "A time budget in the picker"; "Last updated"), `docs/BUG_BACKLOG.md` header, version bump (`package.json` → `npx -y npm@11 install`)
