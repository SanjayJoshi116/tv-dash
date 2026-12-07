## Context

After 0.4.223, `demoCsv.ts` has ~11 hand-written rows built by `demoRow` into header-keyed records (0.4.222), a clean `DEMO_CSV` and `DEMO_EDGE_CSV`, a test deriving its expectations from `KNOWN_STATUSES` / `NOTICE_REASONS` / progress states, and a build guard that refuses warnings. Row order = watch order (last rows most recent, `recentFirst()`). See proposal.md for the motivation.

## Goals / Non-Goals

**Goals:** ~150 believable fictional shows, byte-stable output, internally consistent rows (no notices), readable generator code.
**Non-Goals:** posters (TMDB host only; `src/components/` P3 owns the fallback); a size parameter; generating the e2e `TEST_CSV` (tests must not change when the demo does).

## Decisions

- **PRNG: mulberry32 with a fixed seed**, one stream consumed in a fixed order, wrapped as `rng()` with helpers `pick(list)`, `weighted([[value, weight]])`, `int(min, max)`, `normal(mean, sd)` (Box–Muller from two draws), `chance(p)`. ~20 lines, no dependency. Changing a weight changes the library — fine, the test pins properties, not values.
- **No clock**: every date derives from a constant anchor (`DEMO_TODAY = '2026-11-30'`); Last Watched dates step back from it along the watch order. The library doesn't age differently per build.
- **Consistency by construction** (so the clean test holds): seasons → episodes per season (by genre / runtime) → Total Episodes; Seasons Watched = a prefix `1..k`; Episodes Watched = full seasons + the partial season's watched count; Partial Season `S{k+1}:w/n` only when `k + 1 ≤ seasons`; Total Runtime Watched = watched × runtime; Returning Series / In Production may have more seasons than watched; Planned / Pilot have 0 watched. Status mix ~ the real library's (Ended ≈ 2/3, Returning ≈ 1/4, Canceled, a few Planned / Pilot / In Production).
- **Spread**: genres from TMDB's list, weighted (Drama, Crime, Comedy heavier), 1–3 per show; first-air year weighted to 2005–2024 with a tail to 1985; rating `normal(7.4, 0.8)` clipped to 4.5–9.4, ~5 % unknown; vote count / popularity log-normal; runtime by genre (comedy / animation 22–30, drama / crime 42–60); language mostly `en` with `ko`, `ja`, `es`, `fr`, `de`, `da`; ~12 fictional networks; keywords from per-genre pools.
- **Watch order**: shows are generated, then ordered: not-started shows scattered, completed and in-progress ones in a plausible sequence; the last ~40 rows get Last Watched dates (non-decreasing toward the end), so "recent" features and the dated views have data. ~12 in progress, ~25 not started.
- **Names**: titles from patterns over word lists ("The {Noun}", "{Adj} {Noun}", "{Place} {Noun}s"), creators / actors from first + last name lists; uniqueness enforced by retrying from the same stream (deterministic). Titles can still coincide with a real one by chance; no real show's metadata is attached, which is what the spec requires. Obvious famous titles in a small denylist checked by the test.
- **Anchors first**: the hand-written rows (Harbor Lights, …; "Cold Case Files" → "Cold Trail") keep their TV IDs 101–112 and stay at the front of the order; generated TV IDs start at 1000.
- **Module split**: `demoLibrary.ts` exports `generateDemoShows(seed, count)` returning header-keyed records; `demoCsv.ts` composes anchors + generated + (edge) rows. Pure, so the build script and the dev chunk run the same code.

## Risks / Trade-offs

- [A generated row trips a parser notice] → caught by the clean-set test and the build guard; construction rules above prevent the known ones.
- [Charts look artificial (too uniform)] → weights tuned by looking at the dev `?data=demo` Dashboard and Statistics during apply; the test only pins spread minimums.
- [The demo chunk grows] → dev-only and the build script; a few KB of word lists. Production bundle checked in `dist`.
