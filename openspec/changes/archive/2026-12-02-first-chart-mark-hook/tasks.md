## 1. Hook

- [x] 1.1 `src/hooks/useFirstChartMark.ts` — `useEffect(() => { if (enabled) markFirstChart() }, [enabled])`
- [x] 1.2 `useFirstChartMark.test.ts` (jsdom, `markFirstChart` spied): enabled → once; disabled → never; false → true → once

## 2. Callers

- [x] 2.1 `ChartCard`: `useFirstChartMark(!empty)`, drop the fragment + element
- [x] 2.2 `SidebarTabs`: call the hook in the component that renders the ratings chart (only when that chart renders — move into a small inner component if the tab is conditional), drop `<FirstChartMark />`
- [x] 2.3 Delete `FirstChartMark.tsx`; grep for leftovers

## 3. Verify & docs

- [x] 3.1 `npm run lint`, `npm test`, `npm run build`, `npm run e2e`
- [x] 3.2 `Claude_History.md` + `CLAUDE.md` if a rule changed (Load timing), `IDEAS.md` (remove the P3 idea; Hooks section "no open ideas"), `CHANGELOG.md`, `features.txt`, version 0.4.95
