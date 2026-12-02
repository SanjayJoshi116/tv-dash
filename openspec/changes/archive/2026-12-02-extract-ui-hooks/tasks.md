## 1. Breakpoints and columns

- [x] 1.1 `src/utils/responsiveColumns.ts` (moved, pure) + `src/hooks/useBreakpoints.ts` (`useBreakpoints`, `useResponsiveColumns`); tests: first render already correct with `stubMatchMedia`, live change, tier fallthrough, queries match antd's token min-widths
- [x] 1.2 Switch `ShowGrid`, `StatsBar`, `ChartsSection` (chart height), `ShowsSkeleton`, `StatisticsSkeleton`, `ShowDetailSkeleton` to the new hooks; `constants/ui.ts` keeps the tier tables only
- [x] 1.3 e2e `skeletons.spec.ts`: an init-script `MutationObserver` records the placeholder grid's column count on every change while the CSV is held at 1280px → never 1; `BUG_BACKLOG.md` item moved to Fixed

## 2. Scroll direction

- [x] 2.1 `src/hooks/useScrollDirection.ts` (`[visible, show]`, `resetKey`, thresholds as options) + jsdom test (down > 8 hides, up > 8 / near top shows, small deltas keep, 800ms guard only when mounted scrolled, `resetKey` change re-shows, state set only on change)
- [x] 2.2 `BottomNav` uses it; `mobile-nav.spec.ts` / `reduced-motion.spec.ts` unchanged and green

## 3. Clamp overflow and sidebar

- [x] 3.1 `src/hooks/useClampOverflow.ts` + test (fake `ResizeObserver`: overflow / fits / disabled keeps value / disconnect on unmount / no `ResizeObserver`); Show Detail uses it
- [x] 3.2 `src/hooks/useSidebarCollapsed.ts` + test (initial read, write, throwing storage both ways); `AppLayout` uses it
- [x] 3.3 e2e `mobile-nav.spec.ts`: collapse the sidebar at 1280px → resize to 375px → back to 1280px → still collapsed; remove the Open follow-up from `IDEAS.md`

## 4. Verify & docs

- [x] 4.1 `npm run lint`, `npm test`, `npm run build`, `npm run e2e` — done 2026-12-02: lint + build clean, 1268 unit, 321 e2e, 5 PWA, 9 sub-path
- [x] 4.2 `CLAUDE.md` (ShowGrid columns: `useResponsiveColumns`, not antd's hook; the new hooks in BottomNav / Show Detail / sidebar notes), `IDEAS.md` (drop the P1 item), `CHANGELOG.md`, `features.txt`, version 0.4.84
