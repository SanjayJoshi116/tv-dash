## Why

Show cards are the most-used element of the app, but they're `role="button"` divs: middle-click, Ctrl-click, "Open in new tab" and "Copy link" don't work. The Shows grid card says "12 eps watched" with no total or completion, so progress can't be read at a glance; screen-reader users hear only the name. Every card thumbnail downloads TMDB's 500px poster even when it's drawn 36–200px wide, and browsing means opening each show to read what it's about. `IDEAS.md` → Components P1 "Cards are real links", P1 "Progress on `ShowCard`", P2 "`ShowCard` richer `aria-label`", P3 "Poster `srcSet`", P3 "Card hover preview".

## What Changes

- Every clickable show element (Shows grid cards, Dashboard Highlights / Continue Watching / Recently Watched cards, Not Started rows, Show Detail's "More like this") is a real link to the show's page: new tab, middle-click, copy link all work. Grid arrow-key navigation is unchanged.
- Shows grid cards show watch progress: a thin bar along the poster's bottom edge in the completion tier color, "12 / 62 eps" text, and a "Completed" mark when finished.
- Card accessible names describe the show: name, first-air year, rating and progress (e.g. "Breaking Bad, 2008, rated 8.9, 62 of 62 episodes watched").
- Poster thumbnails from TMDB request a size close to how big they're drawn (no 500px image for a 48px thumbnail); other poster URLs are unchanged.
- On devices with a mouse, resting on a Shows grid card shows a preview (tagline, start of the overview, status) after a short delay.

## Capabilities

### New Capabilities
- `show-cards`: how show cards and rows link, describe themselves, show progress, load posters and preview.

### Modified Capabilities
- `grid-keyboard-nav`: "Opening and describing" — Enter opens (native link); Space no longer opens a card. One Tab stop and arrow keys unchanged.

## Impact

- `src/components/ShowCard.tsx`, `ShowGrid.tsx` (roving focus on the link element; `sizes` per column count), `PosterThumb.tsx` (`srcSet` / `sizes`), `src/pages/dashboard/ShowRowCard.tsx`, `NotStartedList.tsx`, `ShowDetailPage.tsx` (More like this), `src/utils/showLink.ts` (replaced by a link component), `src/utils/posterColor.ts` (TMDB size helper generalized and moved to `utils/posterUrl.ts`).
- Security: link targets are `/shows/${tvId}` (validated integer), the same rule as the existing watch-order links.
- Docs: `CLAUDE.md` (clickable elements, poster fallback, Tests), `IDEAS.md`, `CHANGELOG.md`, `features.txt`, README, version 0.4.58.
