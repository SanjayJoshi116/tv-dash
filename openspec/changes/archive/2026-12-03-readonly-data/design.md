## Context

`parseSeriesCsv` builds `TvSeries` objects and the store publishes `data: TvSeries[]`. `getTvIndex(data)` and `relativeRatingScale` cache per array identity. Since `es2023-lib`, `toSorted` / `toReversed` exist, so read-only arrays lose nothing.

## Goals / Non-Goals

**Goals:** no code path can mutate the published rows or array without a cast.
**Non-Goals:** runtime freezing (`Object.freeze` costs at 159+ rows × every load and only catches what types already catch); deep-readonly utility types.

## Decisions

- **Declare the interface read-only directly** (`readonly tvId: number`, …) rather than `Readonly<TvSeries>` at each use: one place, and object spreads (`{ ...s, x }`) still produce plain objects where tests need them.
- **`TvData = readonly TvSeries[]`** alias: the name used in store state, `DataGate` children, page props and helper signatures. Inner helpers that take one show keep `TvSeries`.
- **Parser:** an internal `MutableTvSeries` (mapped type removing `readonly`) while building; the return type is `TvData`. Only `parseSeriesCsv.ts` may name it (not exported).
- **Fixtures:** `makeSeries()` returns `TvSeries`; tests that tweak a row use spreads. A test that truly needs mutation casts explicitly with a comment.
- **Order:** types first, then fix compile errors outward (utils → data → components → pages → tests); each error that is a real mutation (if any) is fixed with `toSorted` / spread, not a cast.

## Risks / Trade-offs

- [Third-party props typed mutable (antd `Table dataSource`, Recharts `data`)] → they accept `readonly` arrays as `any[]`-ish in most typings; where not, pass a `readonly` → mutable cast at the boundary in one helper with a comment (data is not mutated by those libraries).
- [Large mechanical diff] → no logic changes; reviewed by `tsc -b` plus the full unit suite.
