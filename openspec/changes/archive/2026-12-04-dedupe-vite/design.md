## Context

Two Vite majors in `node_modules`: top-level (app build, dev server, preview for e2e) and nested under Vitest. The custom plugins use `transformIndexHtml`, `configureServer` / file watching and `handleHotUpdate`.

## Goals / Non-Goals

**Goals:** a single Vite version; the dev server, build, PWA output and sub-path build unchanged.
**Non-Goals:** React 19 / Recharts 3 (`react-19-recharts-3`), bundle splitting (`bundle-budget`).

## Decisions

- **Follow Vitest's Vite major** (read from `vitest/package.json` peer range at apply time) rather than pinning Vitest down: Vitest is the newer side and moves faster.
- **Plugin APIs:** `handleHotUpdate` → the new major's hot-update hook if renamed; HTML injection stays `transformIndexHtml` with `injectTo: 'head'`. Each custom plugin keeps its unit / e2e coverage (`themeBootScript.test.ts`, `e2e:pwa`, `e2e:subpath`).
- **Gate:** dev, `build`, `build:pages`, `e2e`, `e2e:pwa`, `e2e:subpath` all green, and `npm ls vite` prints one version; otherwise revert and record why.

## Risks / Trade-offs

- [`vite-plugin-pwa` lags the new Vite major] → check its peer range first; if unsupported, stop and record (no fork / override).
- [Changed defaults (e.g. `build.target`, CSS handling, `server.fs`)] → explicit config for the ones the app relies on; PWA precache list diffed before / after.
