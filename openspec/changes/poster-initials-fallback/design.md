## Context

`PosterThumb` (71 lines, 7 callers) renders the `<img>` (TMDB `srcset`, lazy) or, for a null / failed URL, a box with `bg` (`theme.posterFallbackBg` from every caller) and a `VideoCameraOutlined` sized by `iconSize` (12 in the Quick switcher, 14–18 in rows / table, 28–40 on the picker / grid). `Theme.chartColors` holds 10 colors; `KNOWN_GENRES` (`types/series.ts`) has a fixed order. Color math lives only in `utils/color.ts` (`withAlpha`, `paletteAt`, `contrastRatio`, `readableTextOn`).

## Goals / Non-Goals

**Goals:** a placeholder that tells shows apart and fits every theme, with no caller change.

**Non-Goals:** changing the hero's poster tint (its untinted fallback stays, `poster-tint`); generated artwork beyond initials; remote placeholder services (CSP / privacy: none).

## Decisions

- **Genre tint:** `paletteAt(theme.chartColors, KNOWN_GENRES.indexOf(genre))` for the show's first known genre — stable across libraries (unlike `uniqueGenres` order) and per theme. With 10 colors some genres share a tint; the initials carry the identity, the tint is a hint. No known genre → `bg` alone.
- **Opaque gradient stops, not alpha:** `linear-gradient(135deg, mix(tint, bg, t), bg)` with a `mixColors(a, b, t)` added to `utils/color.ts` (alpha over an unknown parent would make contrast untestable). The initials' color: `readableTextOn` the mid-point stop, checked by a test against both stops in every built-in theme × all 10 chart colors (≥ 3:1, large decorative text); `t` is tuned until the test passes. Custom themes go through the same helpers (their chart colors are user-picked; no floor asserted).
- **Initials:** `posterInitials(name, max)` in `utils/format.ts` next to `showName`: words split on whitespace, a leading The / A / An dropped when more words follow, first grapheme of each word (`Intl.Segmenter`, so "Élite" → "É" and CJK works), upper-cased with `en-US`; `max` = 1 when `iconSize < 14`, else 2; font size from `iconSize`. Blank name → `showName`'s "Untitled show" → "US".
- **One `PosterPlaceholder` component** (`src/components/`), used by `PosterThumb` and by Show Detail's hero (`ShowDetailPage.tsx` ~345, a 48px icon today) so both look the same; it carries `data-poster-placeholder` for e2e (the `fallbackIcon` helper switches to it, no test reads the icon class).
- **Accessibility:** the letters are `aria-hidden`; the box keeps no label (cards / links already carry the name, the `<img>` keeps `alt`).
- **Fade-in:** `opacity` 0 → 1 with `transition(MOTION.<x>, reducedMotion)` on `onLoad`; reduced motion → opacity 1 from the start. A ref callback marks the image loaded when `img.complete` is already true (cached image whose `load` fired before React attached) so it can't stay at 0. Plus `decoding="async"`.

## Risks / Trade-offs

- [Visual churn in screenshots / a future visual-regression baseline] → retake the README images in this change; `demo-visual-regression` should land after it.
- [Grapheme segmentation cost per card] → one `Intl.Segmenter` instance, ≤ 2 words per name; memoized per render of a few hundred cards at most.
- [Two shows with the same initials and genre look alike] → acceptable: the name is always next to the thumbnail.
