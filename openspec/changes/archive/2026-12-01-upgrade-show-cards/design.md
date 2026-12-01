## Context

`showLinkProps(tvId, navigate)` (`utils/showLink.ts`) makes a `Card` / div a `role="button"` with click / Enter / Space → `navigate`, prefetch on hover / focus. Used by `ShowCard`, `ShowRowCard`, Not Started rows and Show Detail's More like this. `ShowGrid` (v0.4.53) runs a roving tabIndex: each card has `data-grid-index`, `tabIndex` 0/-1 and reports focus via `onGridFocus`; arrow keys focus `[data-grid-index=n]`. `PosterThumb` renders `<img src=posterUrl loading="lazy">` with an `onError` fallback. `utils/posterColor.ts` has `smallPosterUrl` (TMDB `w\d+` → `w92`).

## Goals / Non-Goals

**Goals:** real `<a>` for every show element without breaking roving focus; one link component; progress + names from existing helpers (`progressOf`, `formatRating`, `showName`); smaller poster downloads.

**Non-Goals:** preview on touch (long-press opens the browser's link menu — a preview there would fight it) or on keyboard focus (arrow navigation would pop a preview per card; the richer accessible name covers it); changing the table view.

## Decisions

- **`ShowLink` component** (`src/components/ShowLink.tsx`): react-router `Link to={`/shows/${tvId}`}` + `onMouseEnter` / `onFocus` = `prefetchShowDetail`, `aria-label`, passes `tabIndex` / `data-grid-index` / `onFocus` / `style` through, `display: block`, `color: inherit`, no underline. It wraps the existing `Card` (the `<a>` is the focusable element; the Card keeps `hoverable` looks). `showLinkProps` is deleted; `activateOnKey` stays for other role=button uses (none left for shows). Focus ring: the browser's default `<a>` outline (CLAUDE.md rule: no inline `outline`).
  - Alternative: Card `onClick` + an inner stretched link — rejected: two interactive layers, harder roving focus.
- **Roving focus**: `ShowGrid` already queries `[data-grid-index=n]` — the attribute moves to the `<a>`; `nextIndex` unchanged. Enter is native link activation (no handler). Space no longer opens (links don't) — acceptable, matches browser links; the grid hint text is updated ("Enter to open").
- **Accessible name**: pure `showAccessibleName(s)` in `derive.ts`: `[showName(s), firstAirYear, rating != null && `rated ${formatRating(r)}`, total > 0 && `${watched} of ${total} episodes watched`].filter(Boolean).join(', ')`. Used by every show link (Dashboard cards keep their section prefix, e.g. "Top rated: …").
- **Progress**: `ShowCard` gets a 3px absolutely-positioned bar at the poster bottom (`completionColor(pct, theme)` on a `theme.chartGrid` track), text "`watched / total` eps" (total 0 → "`watched` eps", no bar), and a `CheckCircleFilled` "Completed" pill bottom-left of the poster when `progressOf(s) === 'completed'` (`tiers.success.fill` / `onFill`). Decorative parts `aria-hidden` (the name carries it).
- **Poster sizes**: `utils/posterUrl.ts` — `tmdbSized(url, size)` (generalizes `smallPosterUrl`, which becomes `tmdbSized(url, 'w92')`), `tmdbSrcSet(url)` → `w92 92w, w185 185w, w342 342w, w500 500w` or `undefined` for non-TMDB URLs. `PosterThumb` takes optional `sizes`; numeric `width` → `sizes={`${width}px`}` automatically. `ShowGrid` passes `sizes` = `calc(min(100vw, 1600px) / ${columnCount})` to its cards. `src` stays the original URL (fallback for no-`srcset` browsers). The `onError` fallback keys on `posterUrl` as today.
- **Hover preview**: antd `Popover` around the card link, `trigger="hover"`, `mouseEnterDelay={0.5}`, `placement="right"` (auto-adjust), enabled only when `useMediaQuery('(hover: hover) and (pointer: fine)')`; content = tagline (italic), `overview` clamped to 5 lines, status `Tag` (`statusTagColor`). Lazy: Popover renders content only when open. Under reduced motion antd motion is already off via `token.motion`.

## Risks / Trade-offs

- [Wrapping a `Card` in `<a>` — block content inside an anchor] → valid in HTML5; Card contains no other interactive element (genre Tags are plain).
- [Space no longer opens a card] → documented in the grid hint; Enter is the link convention; e2e updated.
- [srcset picks a larger rendition on high-DPI screens] → intended; still smaller than w500 for thumbnails.
- [Popover on every grid card] → antd creates the portal only on open; `memo`'d cards keep stable props.
