## Why

React 18.3 and Recharts 2 are a major behind; React 19 also changes the StrictMode / `set-state-in-effect` story CLAUDE.md documents. 21 of 23 changes for `docs/IDEAS.md` → Outside `src/`; late on purpose, after the e2e helpers and flake work make the suite a reliable safety net.

## What Changes

- Upgrade `react`, `react-dom` (+ types) to 19 and `recharts` to 3; antd and React Router versions that support React 19.
- Fix breaking changes (removed APIs, ref-as-prop, Recharts 3 props / types, tooltip and `ResponsiveContainer` changes).
- Re-check the CLAUDE.md rules that cite React 18 behavior (StrictMode double effects, `set-state-in-effect` suppressions) and update them.
- **Gate:** full unit + e2e + PWA + sub-path suites green and no visible chart differences in the e2e screenshots / table views; otherwise revert and record why (worked on main — no branch).
- No intended behavior change (`skip_specs`).

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
<!-- none -->

## Impact

- `package.json`, `package-lock.json`, components using removed React APIs, all Recharts charts (`src/components/charts/`, `SidebarTabs`), `CLAUDE.md` (React rules), `docs/Claude_History.md`.
- Docs: `docs/Claude_History.md`, `docs/IDEAS.md` (remove Outside `src/` P2 "React 19 / Recharts 3"), `CHANGELOG.md`, `docs/features.txt` header, `docs/BUG_BACKLOG.md` header, `docs/IDEAS.md` "Last updated", version 0.4.189 (`package.json` → the CLAUDE.md lock-file command)
