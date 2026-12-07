## Context

`utils/picker.ts` is pure: `pickerPool` / `pickerCandidates` narrow, `pickerWeight(s, mean, favorite)` = `(1 + max(0, rating − 5)²) × (favorite ? 2 : 1)`, `pickWeighted` draws once with an injected RNG. `WatchPicker` keeps `PickerOptions` in component state (reset on each open) and re-draws through `restrict`. `minutesLeft(s)` (`utils/progress.ts`) = episodes left × runtime, `null` when the runtime is unknown.

## Goals / Non-Goals

**Goals:** a budget that shifts the odds without ever emptying the pool, testable as pure weights.

**Non-Goals:** using `Partial Season` / the season in progress (almost no data yet; can refine `minutesLeft` later); a free-form minutes input; saving the budget.

## Decisions

- **Weights, not a filter or a sort:** the picker is a weighted random draw, so "fits first" becomes a factor: fits (`runtime ≤ budget`) ×4, unknown runtime ×1, too long ×0.25; a fitting show with `minutesLeft(s) != null && ≤ budget` ×2 on top. Ratios large enough to feel (a 25-min show 16× a 60-min one at 30 min) but nothing reaches 0, so the pool and "Pick again" behave as today. Alternative (exclude too-long shows) rejected: with half the runtimes unknown it would be inconsistent and could empty a narrowed pool.
- **`PickerBudget = 'any' | 30 | 60 | 180`** in `PickerOptions` (default `'any'`); `budgetWeight(s, budget)` exported and multiplied into `pickerWeight` via a new optional parameter, so existing callers / tests keep their numbers. `normalizePickerOptions` leaves the budget untouched (it never invalidates).
- **Control:** a `Segmented` (`id="picker-budget"`, `aria-label="Time I have"`) below the mode control, options from a constant in `constants/labels.ts`; labels via `formatDuration` where it fits ("30 min", "1 h") plus "Any time" / "An evening".

## Risks / Trade-offs

- [The effect is probabilistic, so a user may still see a long show] → intended (not excluded); the spec's scenarios are tested on weights, not draws.
- [Shows with unknown runtime (~half the real library) are neutral] → they stay possible; the generator fills runtimes as rows are refreshed.
