## Context

`tsconfig.json`: `target` / `lib` `ES2020`. `vite.config.ts` leaves `build.target` at Vite 5's default (`modules`: Chrome 87, Safari 14, Firefox 78). The PWA / service worker build uses the same output. `tsconfig.node.json` (boot-script modules) has no `lib` set.

## Goals / Non-Goals

**Goals:** ES2023 types and runtime methods available everywhere in `src/`; the deployed bundle's browser floor matches what the code calls.
**Non-Goals:** polyfills (core-js); ES2024+ (`Object.groupBy`, `Set` methods — Safari 17.x only); changing `tsconfig.node.json`.

## Decisions

- **Floor = first versions with `toSorted`:** `build.target: ['es2022', 'chrome110', 'edge110', 'firefox115', 'safari16']` (esbuild has no `es2023` syntax level beyond es2022 that matters here). One constant comment in `vite.config.ts` names the methods that set the floor.
- **No polyfill:** every evergreen browser auto-updated in the last 2 years has them; an installed PWA on an old iOS is the only realistic miss — accepted, documented.
- **Mechanical rewrite, by grep:** `grep -rnE "\[\.\.\.[a-zA-Z.]+\]\.sort\(|\.slice\(\)\.(sort|reverse)\(" src` — each hit becomes `toSorted` / `toReversed`. Sorts on arrays the function itself just built (`.map(...).sort(...)`) stay `sort` (no copy needed, no shared array).
- **Lint fence (soft):** `no-restricted-syntax` on `[...x].sort(` spread-then-sort → "use toSorted". Keeps the idiom from returning.

## Risks / Trade-offs

- [A user on Safari 15] → blank page at the first `toSorted`. Mitigation: README + CHANGELOG note; the error boundary shows "Something went wrong" rather than nothing.
- [Test runtime] → Node 20+ needed; CI already uses it (verify in `ci.yml`).
