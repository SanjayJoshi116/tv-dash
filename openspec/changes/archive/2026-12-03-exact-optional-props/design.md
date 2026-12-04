## Context

Measured 2026-12-03: 35 errors. Most are props forwarded as `prop={maybe}` where `maybe: T | undefined`, into a component declaring `prop?: T`.

## Goals / Non-Goals

**Goals:** flag on; absent vs `undefined` distinction meaningful where data is persisted (`PersonalEntry`, settings records).
**Non-Goals:** rewriting component APIs.

## Decisions

- **Forwarding props** (a wrapper passes its own optional prop down): declare the inner prop `?: T | undefined` — the wrapper's `undefined` legitimately means "not set". Avoids conditional-spread noise in JSX.
- **Data records** (`PersonalEntry`, `PersonalPatch`, store snapshot fields): keep `?: T` strict; fix writers with conditional spreads — these are the cases the flag is for.
- **No `as` casts** to silence it.

## Risks / Trade-offs

- [Spread noise in JSX] → limited to data records; props use the `| undefined` form.
