## Why

A show without a usable poster gets a dim camera icon (`PosterThumb`). The real library has one such show, but the public demo has no posters at all (fictional shows; posters are allowed only from TMDB), so every card, row and thumbnail on the live site is the same grey icon: the first impression of the project looks unfinished, and cards are told apart only by their text.

## What Changes

- The placeholder becomes the show's initials over a gradient tinted by its first genre's theme chart color (plain fallback background when the show has no known genre); the initials are decorative (the show's name stays the accessible name, as today)
- Small thumbnails (Quick switcher) show one initial, larger ones up to two
- A loaded poster fades in (no fade under reduced motion); poster images decode asynchronously
- One placeholder for every poster: the thumbnails (grid cards, table, Dashboard rows, Quick switcher, What should I watch?, Show Detail's similar shows, all via `PosterThumb`) and Show Detail's hero poster (its own icon today); the hero's poster tint keeps its untinted fallback

## Capabilities

### New Capabilities

_None._

### Modified Capabilities

- `show-cards`: new requirements "Poster placeholder identifies the show" and "Posters fade in"

## Impact

- `src/components/PosterThumb.tsx` (callers unchanged) and a `PosterPlaceholder` it shares with the hero in `src/pages/ShowDetailPage.tsx`; a pure `posterInitials(name)` helper and a placeholder-color helper (color math in `src/utils/color.ts`: a `mixColors` there if needed)
- e2e: the `fallbackIcon` helper (`e2e/fixtures.ts`, 5 uses in `dashboard` / `show-detail` specs) finds the placeholder instead of the camera icon
- Tests: helper unit tests, a contrast check over every built-in theme × chart color, `PosterThumb` jsdom test
- The README screenshots are retaken (`npm run screenshots`): the demo's cards change
