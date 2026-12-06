## 1. Show links

- [x] 1.1 `ShowLink`: `plain?: boolean` (default `true`); `plain={false}` skips `PLAIN_LINK` (style still merges); unit test both looks
- [x] 1.2 ShowTable name link → `<ShowLink plain={false}>` (aria-label = the show's name; keep `fontWeight: 500`)
- [x] 1.3 Show Detail not-found "Did you mean" links → `<ShowLink plain={false}>`
- [x] 1.4 WatchOrderNav `NeighborLink` → `<ShowLink>` (keeps `id`, aria-label and its inline style); drop its own prefetch handlers

## 2. Page links

- [x] 2.1 StatCard link: `viewTransition={!reducedMotion}` (`usePrefersReducedMotion`)
- [x] 2.2 NotFoundPage "Did you mean <page>" link: `viewTransition={!reducedMotion}`
- [x] 2.3 QuickSwitcher page row: a plain click on its `<Link>` → `preventDefault`, no `stopPropagation` (the row's `go(item)` navigates through `useGo`); a modified click unchanged; show rows unchanged; `QuickSwitcher.test.tsx` case (plain click on a page row closes + navigates once; Ctrl-click leaves it open)

## 3. Verify & docs

- [x] 3.1 Targeted unit tests (`ShowLink` / `ShowTable` / `StatCard` / `NotFoundPage` / `ShowDetailPage` / `WatchOrderNav` / `QuickSwitcher`); e2e `reduced-motion.spec.ts` "page transitions": + a StatCard click and a ShowTable name click each start one transition, a quick-switcher "Statistics › <group>" click on `/stats` starts none; reruns of `show-detail`, `quick-switcher`, `dashboard`, `not-found` specs
- [x] 3.2 `CHANGELOG.md`, `docs/features.txt` header, `docs/BUG_BACKLOG.md` (close the page-transitions links entry → Fixed in 0.4.220) + `docs/IDEAS.md` (remove `src/routes/` P2 → the section closes) "Last updated", `docs/Claude_History.md` (the `plain` prop, the quick-switcher click path); version 0.4.220
