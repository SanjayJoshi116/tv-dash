## Context

Consumers: `PosterThumb`, Show Detail hero, poster tint (`usePosterColor`, CORS fetch), `tmdbSrcSet` (TMDB size variants). e2e serves TMDB-shaped URLs for the tint spec and a relative `BROKEN_POSTER` (`/e2e-broken…`) for `onError`.

## Decisions

- **Check in the parser** (column kind `poster`), not at render: one place, and the store / export / similar-shows all see the cleaned value. Unknown = `''` (existing convention for the poster string; consumers already test truthiness of `posterUrl` for "has poster" — unchanged).
- **`isAllowedPosterUrl(s)`** (`posterUrl.ts`): `new URL(s)` succeeds, `protocol === 'https:'`, `hostname === 'image.tmdb.org'`. Blank → allowed-as-empty (no warning).
- **Notice, not skip** (`level: 'notice'`, reason `unsafe-poster`, appended to `WARNING_REASONS`), message `tv_series.csv: record N (Name) — poster URL not allowed, placeholder shown`. The URL itself is not echoed (it's attacker text; the banner renders text safely, but it adds nothing).
- **Export writes the cleaned value** — accepted: re-importing an exported file can't reintroduce it.
- **No config switch** for other hosts; revisit if a real need appears.

- **Test posters (found while applying):** e2e `GOOD_POSTER` was a `data:` URI and the unit `VALID_ROW` used `https://example.com/bb.jpg` — both would now be dropped. `GOOD_POSTER` → `https://image.tmdb.org/t/p/w500/e2e-good-poster.png` (fixture-served 1×1 PNG, CORS `*`, any rendition), `VALID_ROW` → `https://image.tmdb.org/t/p/w500/bb.jpg`. The `shows.spec` "other hosts unchanged" srcset case uses a TMDB `original` URL instead.

## Risks / Trade-offs

- [A user's CSV with posters from another CDN loses them] → visible notice explains it; documented in CHANGELOG.
- [e2e relying on the relative broken URL] → moved to `https://image.tmdb.org/t/p/w500/e2e-broken.jpg`, fulfilled by the fixture with the same non-image body.
