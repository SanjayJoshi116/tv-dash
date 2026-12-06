## Context

Page transitions are asked for in three places today: `useGo` (computes "the path changes and motion isn't reduced" per call), `ShowLink` and `FilterLink` (`viewTransition={!reducedMotion}`, correct because each always changes page). `ShowLink` always applies `PLAIN_LINK` (block, inherit color, no underline) and names its poster for the morph on a plain click (`nameMorphSource`, which also strips the name from every other morph poster, the current hero included). See proposal.md for the five links that miss it.

## Goals / Non-Goals

**Goals:**
- Every in-app page link cross-fades unless reduced motion; a same-page link stays instant
- Show links follow the `ShowLink` rule again

**Non-Goals:**
- A general `<AppLink>` / lint fence on raw `Link` (dropped in the 2026-12-06 feasibility pass)
- Poster morphs from links without a card poster (WatchOrderNav, the table, "Did you mean")
- Any change to Back / Forward replays (React Router's, accepted in 0.4.218)

## Decisions

**1. Show links become `ShowLink`, not `Link` + `viewTransition`.** It brings prefetch, the poster rule and the cross-fade in one place, and restores the CLAUDE.md rule. Alternative: add `viewTransition` to each raw `Link` — fixes the motion but leaves three rule breaks and three copies of the prefetch handlers.

**2. `ShowLink` `plain?: boolean` (default `true`).** `plain={false}` drops `PLAIN_LINK`, so the anchor keeps antd's global link color / hover from `ConfigProvider` (theme-correct, no hex). Alternative: pass `style={{ color: theme… }}` — duplicates antd's link color and hover underline by hand. WatchOrderNav uses `plain={false}` too (it was a raw antd-colored link; its own `style` sets the layout).

**3. WatchOrderNav as `ShowLink`: cross-fade only.** `nameMorphSource` finds no card poster inside it and clears the current hero's name, so no morph between the two heroes; the new hero mounts named as usual. Alternative: let hero → hero morph — two different posters sliding into each other reads as noise, and naming both would need the hero to opt in per click.

**4. StatCard / NotFoundPage: `viewTransition={!reducedMotion}`.** Each always leaves the current page (StatCard → Shows from Dashboard; NotFound → a table page), so the static answer is right — the same reasoning as `FilterLink`. Alternative: route them through `useGo` — loses the real `<a>` behaviour or needs an onClick shim for no gain.

**5. Quick switcher page row: a plain click goes through the row's `go(item)`.** `onLinkClick` today calls `stopPropagation` and lets the `<Link>` navigate. For a page row, a plain click instead calls `preventDefault` and lets the click reach the row (`go(item)` → `useGo`, whose predicate keeps `/stats?tab=…` on `/stats` instant); a modified click (new tab) still goes to the browser. Show rows keep today's path (a `ShowLink` always changes page and morphs). Alternative: a `usePageTransition(to)` hook on the link — a second copy of `useGo`'s predicate, the thing the dropped `<AppLink>` would have centralized.

## Risks / Trade-offs

- [`plain={false}` look differs from the old raw `Link`] → the old links used antd's global anchor style too; check the table and the not-found list in light / dark once
- [ShowTable name links gain `data-morph` behaviour] → none: there is no poster in the cell; `nameMorphSource` only clears names
- [Quick-switcher click now closes via `go` (which calls `onClose`) instead of `onLinkClick`] → same order as Enter; unit test covers plain vs modified click
- [WatchOrderNav keys (`[` / `]`) already use `useGo`] → unchanged; only the click path moves
