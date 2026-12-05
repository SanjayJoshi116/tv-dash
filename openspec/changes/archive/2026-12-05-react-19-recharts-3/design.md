## Context

The app uses React 18.3 (StrictMode), antd 5, React Router 7, Recharts 2 (`ResponsiveContainer`, `Pie`, `Bar`, `Area`, `Scatter`, custom tooltips via `tooltipProps`).

## Goals / Non-Goals

**Goals:** current majors with identical behavior.
**Non-Goals:** adopting new React 19 features (actions, `use`) beyond what the upgrade requires.

## Decisions

- **One change, two steps:** React 19 first (with antd / router compatibility), full suites; then Recharts 3, full suites. Each step can be reverted alone.
- **On main with a keep-or-revert gate** (like `runtime-schema`) instead of a long-lived branch.
- **Chart parity check:** the e2e chart table views (exact values) and a screenshot per Statistics tab before / after.

## Risks / Trade-offs

- [antd 5 React 19 support needs its compat patch] → use the official `@ant-design/v5-patch-for-react-19` only if required; record it.
- [Recharts 3 changes animation / tooltip events] → reduced-motion and tooltip e2e cover them.
