## Context

`useTvData` owns `data / loading / error / warnings / refetch`; `refetch` sets `loading` (pages show their skeleton via `DataGate`) and clears `data` on error (documented: pages never see stale rows next to an error). Staleness is a `controllerRef` identity check; a 10s timeout. `AppLayout` reads the context for warnings / title. `ThemeToggle` renders an antd `Select` (`#theme-select`) of `THEME_OPTIONS` names; `THEMES` holds every theme's `contentBg` / `chartColors`; Custom is built by `AppThemeProvider` (`useThemeSetting().custom`). `BottomNav` calls `onNavigate(item.key)` for every tap; `AppLayout` navigates. The sidebar title is `📺` / `📺 TV`; `public/tv.svg` is the favicon source (indigo on transparent).

## Goals / Non-Goals

**Goals:** background refresh without changing `refetch`'s documented error semantics; previews from theme data (no duplicated colors); small, isolated shell changes.

**Non-Goals:** auto-refresh / file watching (no backend); refresh shortcut key; regenerating PWA icons (artwork unchanged).

## Decisions

- **`refresh()` vs `refetch()`**: `useTvData` gains `refresh(): Promise<boolean>` and `loadedAt: number | null` (set on each successful parse) and `refreshing: boolean`. `refresh` fetches + parses with its own controller (superseded / unmount rules as `refetch`), never touches `loading` / `error` / `data` until success; on success replaces `data` + `warnings` + `loadedAt` together; on failure leaves state as is and resolves `false`. `refetch` (Retry after an error) is unchanged. A refresh while one runs returns the running promise. The PWA's `NetworkFirst` CSV rule means an online refresh hits the network.
  - Alternative: reuse `refetch` — rejected: the skeleton flash + cleared data on failure is the wrong UX for an optional refresh.
- **URL survives**: pages derive everything from the URL and `data`; `ShowsPage`'s canonical-URL effect may clamp a page if rows were removed — intended. Show Detail re-finds the show by id.
- **Header button**: `Button type="text"` `ReloadOutlined` (`spin` while refreshing), `#refresh-data`, `aria-label="Refresh data"`, `Tooltip` title from `relativeTime(loadedAt, now)` (`utils/relativeTime.ts`, pure: "just now" < 45s, "N min ago", "N h ago"; `Intl.RelativeTimeFormat` not used — fixed English like the rest of the UI); `now` read when the tooltip opens (`onOpenChange`), no ticking timer. Failure → antd `message` hook "Couldn't refresh the data". Disabled while `loading` (first load) or `error` (Retry is the path there).
- **Theme previews**: `ThemeToggle` `Select` `optionRender` → name + `ThemeSwatch` (`contentBg` box with 4 dots from `chartColors[0..3]`, `aria-hidden`). Option label stays the plain name (selected value display unchanged, accessible name = name). System → `THEMES[resolveThemeName('System', prefersDark)]`; Custom → `buildCustomTheme(custom.accent, custom.base)` (memoized). Colors come only from `Theme` objects.
- **Tap-to-top**: `BottomNav` compares `item.key` with the current `selectedKey`; equal → `scrollRef.current.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' })` (and shows the bar), no `onNavigate`. Show Detail (selected key Shows) still navigates to `/shows` — "current page" means the exact nav path match.
- **Logo**: `AppLogo` = the `tv.svg` paths as JSX, frame / stand in `token.colorPrimary`, screen in `posterFallbackBg`, play mark `chartText` (contrast checked in the theme contract test) — `aria-hidden`; the visible "TV" text when expanded, `aria-label` on the wrapper "TV Dashboard". 28px.
- **Collapsed tooltips**: antd `Menu` in a collapsed `Sider` shows item tooltips only for string labels; ours are strings — verify, and set `Menu inlineCollapsed` explicitly via Sider; if focus doesn't trigger them (rc-menu focuses `<li>`), wrap labels via `Tooltip` with `trigger={['hover', 'focus']}` only when collapsed.

## Risks / Trade-offs

- [Refresh races a `refetch`] → both go through the controller identity check; the latest started wins.
- [Previews add 11 small DOM trees to the dropdown] → rendered only while open.
- [`scrollTo` smooth unsupported] → falls back to instant.
