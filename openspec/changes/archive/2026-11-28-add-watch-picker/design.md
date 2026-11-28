## Context

`progressOf(s)` classifies shows; `minutesLeft(s)` gives remaining time; Dashboard sections live in `src/pages/dashboard/` and receive data as props. antd `Modal` handles focus trap / Escape (as `ShortcutsHelp` does); global shortcuts are disabled while the cheat sheet is open via the help-open store — the picker should do the same so `g s` doesn't navigate behind the dialog.

## Goals / Non-Goals

**Goals:** deterministic tests via an injected RNG; no repeat on re-roll; accessible dialog.

**Non-Goals:** learning from past picks; saving restrictions; a keyboard shortcut to open the picker (can be added to `SHORTCUTS` later).

## Decisions

- **Weight:** `w = 1 + max(0, (rating ?? librarymean) − 5)²` — a 9.0 show is ~5× as likely as a 6.0, low ratings still possible. Library mean from `avgRating(data)` (fallback 7). Alternative: uniform — ignores quality; strict top-N — no surprise.
- **`pickWeighted(cands, random = Math.random, exclude?)`**: drop `exclude` if `cands.length > 1`, cumulative weights, one `random()` draw. Pure and tested with a stub RNG.
- **State:** `mode: 'either' | 'continue' | 'start'`, `genres: string[]`, `current: TvSeries | null` — all inside `WatchPicker` (mounted only while open: `destroyOnHidden`), so each open starts fresh.
- **Disable global shortcuts while open:** generalize the help-open store from `add-watch-order-nav` into a `modalOpen` counter (`useShortcutsSuspended()`), incremented by `ShortcutsHelp` and `WatchPicker`.
- **Reduced motion:** antd Modal motion already follows `token.motion`; no extra animation.

## Risks / Trade-offs

- [Weight feels opaque] → hint text "Favours higher-rated shows".
- [Generalizing the store touches `add-watch-order-nav` code] → small, covered by its unit test; if that change hasn't shipped, add the counter here instead.
