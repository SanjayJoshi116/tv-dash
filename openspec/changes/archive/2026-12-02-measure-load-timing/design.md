## Context

All loads funnel through `useTvDataSource`: `fetchCsv` (full load / refresh), the IndexedDB reads (saved copy, remembered local file), `file.text()` (opened file), the demo import, then `apply` → `parseCsvAsync` → `publish`. `parseCsvAsync` picks worker vs main thread internally. The meta context already carries `loadedAt` for `RefreshDataButton`'s tooltip.

## Goals / Non-Goals

**Goals:** cheap, always-on User Timing entries; one dev-visible readout.

**Non-Goals:** sending metrics anywhere (no backend, no analytics); Web Vitals; per-chart render timings beyond the first chart.

## Decisions

- **User Timing (`performance.measure` with explicit `start` / `end` and `detail`)**, not a custom log: shows up in DevTools' Performance panel and `performance.getEntriesByName` for e2e / manual checks, zero UI cost. Names: `tvdash:fetch`, `tvdash:parse`, `tvdash:data-shown`, `tvdash:first-chart`; `detail: { origin: 'network' | 'cache' | 'local' | 'demo', worker: boolean, bytes }`. `utils/loadTiming.ts` exposes `startTimer()` → `() => number` (ms via `performance.now()`) and `recordMeasure(name, start, end, detail)` wrapped in `try` (old Safari lacks the options form).
- **Measure in `apply`, publish timing with the data.** `apply` gets the fetch start/end from its caller, times `parseCsvAsync`, and only after the stale check records both measures and sets `loadTiming` state (`{ origin, fetchMs, parseMs | null, worker }`) — so superseded / failed loads record nothing, as the spec requires. "Fetch" for the saved copy / local file = the IndexedDB read / `file.text()`.
- **Worker flag:** an optional `onStrategy?: (worker: boolean) => void` argument to `parseCsvAsync`, called once with the path actually taken (a worker that fails to start reports `false`). Alternative — adding `worker` to the resolved `ParseResult` — would ripple through every consumer of the parse type; rejected.
- **Milestones:** `main.tsx` doesn't need a mark — `start: 0` (time origin) is the page load. `tvdash:data-shown` is recorded on the first `publish` per page load (module flag). `tvdash:first-chart` by a tiny `markFirstChart()` called from `ChartCard`'s and `SidebarTabs`' chart effect (module flag, first call wins).
- **Meta field `loadTiming`** joins the meta context (memoized with it) — the shell's tooltip reads it; pages never re-render for it.
- **Dev-only text:** `RefreshDataButton` appends ` · fetch 84 ms · parse 31 ms` when `import.meta.env.DEV`; tree-shaken from production.

## Risks / Trade-offs

- [Timeline clutter over a long session — one entry per refresh] → measures are tiny; `performance.clearMeasures('tvdash:fetch')` before recording a new one keeps only the latest pair per name except milestones.
- [Timing a worker parse includes worker start-up] → that's the real cost the user waits for; documented.
