## 1. Helpers

- [x] 1.1 `utils/color.ts`: `withAlpha(color, a)` + tests (`#ccc`, `#cccccc`, invalid → unchanged)
- [x] 1.2 `derive.ts`: `avgEpisodeRuntime(data)` + tests (known only, none → `null`)
- [x] 1.3 `src/hooks/useCountUp.ts` + jsdom test (fake rAF / timers: reaches target, disabled → target at once, no replay on value change, cleanup)

## 2. StatCard

- [x] 2.1 Tint via `withAlpha`; optional `info` (focusable info button + Tooltip) and `to` (router `Link`, labelled; none for unknown values)
- [x] 2.2 Count-up (animated value `aria-hidden`, exact value visually hidden); respects `usePrefersReducedMotion()`
- [x] 2.3 `StatCard.test.tsx` (jsdom): compact hover text with precision + suffix, info label + tooltip on focus, `to` renders a link with the label, unknown value → no link, `#ccc` tint present

## 3. Tile sets

- [x] 3.1 `StatsBar`: twelve tiles (Hours with min / years hover; Completed, Not Started, Avg Episode Runtime, Most-Watched Show), links via `showsLink(…, scope)` / `/shows/${tvId}`, info texts; `scope` prop from `StatisticsPage`
- [x] 3.2 `STATS_BAR_COLUMNS` → `{ xl: 6, md: 4, base: 2 }`; `StatisticsSkeleton` 12 tiles
- [x] 3.3 Dashboard tiles: Shows Watched link, Completion Rate / Avg Rating info

## 4. Tests

- [x] 4.1 e2e `statistics.spec.ts`: no Minutes / Years tiles, Hours hover text; Top Genre tile → `?genre=…`; scoped (Crime) Completed tile → `?genre=Crime&progress=completed`; info button focus shows the definition
- [x] 4.2 e2e: Default Dark with a CSV without ratings → Avg Rating tile border color is not `transparent` / default; reduced motion → final values immediately; without it the final value is reached
- [x] 4.3 `skeletons.spec.ts` first-tile position still within 8px

## 5. Verify & docs

- [x] 5.1 `npm run lint`, `npm test`, `npm run build`, `npm run e2e`
- [x] 5.2 `CLAUDE.md` (StatCard: `info` / `to` / tint / count-up; reduced motion list; Tests), `IDEAS.md` (four ideas → Completed; Component tests partly), `BUG_BACKLOG.md` (StatCard tint fixed), `CHANGELOG.md`, `features.txt`, README, version 0.4.60
