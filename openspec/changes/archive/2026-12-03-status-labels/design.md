## Context

`STATUSES` (now in `constants/colors.ts`) holds `{ hex, tag }` per `KnownStatus`, `satisfies Record<KnownStatus, StatusStyle>`. Status tags elsewhere (ShowTable, Show Detail, filters, donut) display TMDB's raw text, which is also the URL filter value.

## Goals / Non-Goals

**Goals:** badge wording from one table; honest Returning Series wording; readable card badge.
**Non-Goals:** renaming statuses in filters / URL / tags (they keep TMDB text = `label`); icons + descriptions (`status-icons`); "new episode since you watched" detection.

## Decisions

- **"Airing" for both badges.** Options considered for Continue Watching: (a) "Airing" — true from the data; (b) "New eps" only when `lastEpisodeAirDate` is after… what? There is no watch timestamp (CSV order only), so "new since you watched" can't be known. (a) chosen; it says the show is still going, which is what both badges were trying to say.
- **`label` = TMDB text today.** Present so later display wording can change in one place without touching URL values; tags keep showing the raw status until a change decides otherwise.
- **`onHex` per status, not computed at render.** Static table, test asserts `contrastRatio(onHex, hex) >= 4.5` via `utils/color.ts`. Values: dark `#141414` on green / orange; `#fff` on the darker red / blue / purple / grey — final picks by the test. Not theme-dependent (badge sits on the poster, its bg is the fixed status hex), so a literal is allowed.
- `statusLabel` / `statusShort` use `lookup()` (CSV text, own-key) and fall back to the status itself.

## Risks / Trade-offs

- [Users used to "Ongoing"] → trivial wording change, noted in CHANGELOG.
