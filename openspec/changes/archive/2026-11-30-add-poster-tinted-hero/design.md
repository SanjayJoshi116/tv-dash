## Context

Posters are `https://image.tmdb.org/t/p/w500/<file>.jpg` (all 158 in the real CSV); TMDB returns `Access-Control-Allow-Origin: *`. Show Detail's hero `<img>` has an URL-keyed `onError` fallback. `utils/color.ts` has hex ↔ RGB ↔ HSL and WCAG contrast; themes provide `contentBg`, text colors, `isDark`. Show Detail reuses one page instance across shows (never key by pathname). Posters aren't cached by the service worker.

## Goals / Non-Goals

**Goals:** never affect poster display; contrast contract preserved; cheap (tiny image, sampled once per URL per session).

**Non-Goals:** tinting cards / Dashboard; palette extraction beyond one color; color-thief-style dependency.

## Decisions

- **Separate small image:** `usePosterColor(url)` creates `new Image()`, `crossOrigin = 'anonymous'`, `src` = the `w92` size when the URL matches `^https://image\.tmdb\.org/t/p/w\d+/` (≈ 5 KB), else the original URL. The visible `<img>` keeps no `crossOrigin` (a CORS change can't blank posters). Draw to a 24×36 canvas, `getImageData` in `try` (tainted canvas throws `SecurityError` → `null`).
- **`dominantColor(rgba)`**: 4-bit-per-channel buckets weighted by saturation × count, skipping near-black / near-white / transparent pixels; returns hex or `null` (greyscale posters → `null` → no tint).
- **`tintBackground(contentBg, color, textColors[])`**: start at mix 18% toward `color`, step down 3% until every text color ≥ 4.5:1 (and border ≥ 3:1 is not required — decorative); `null` at 0. Pure, tested over a sweep of colors on every built-in theme.
- **Hook state:** `{ url, color }` keyed by URL (like `PosterThumb`'s error state) so a stale result for the previous show is ignored without a reset effect; module-level `Map<url, string | null>` session cache; cleanup clears `onload` / `onerror`.
- **Styles:** hero `background: tinted`, `borderColor: mix 35%`, `transition: background-color .4s` unless `usePrefersReducedMotion()`. High Contrast check: `theme.name === 'High Contrast'`.
- **Privacy / network:** extra request only to the same host already serving the visible poster.

## Risks / Trade-offs

- [TMDB drops CORS headers] → tint silently disappears; posters unaffected.
- [Extra request per show] → ~5 KB `w92`, cached by the browser HTTP cache and the session map.
- [Tint clashes with Custom accent] → mix is subtle (≤ 18%); acceptable.
