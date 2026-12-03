## Context

Inline styles only (no CSS). antd's own typography comes from tokens (`antdTheme.ts`, base 14); the literals are for our own small labels, tags, chart ticks and stat numbers.

## Goals / Non-Goals

**Goals:** one named scale; literals on the scale fenced by lint.
**Non-Goals:** changing any size; touching antd token font sizes; responsive type.

## Decisions

- **Names by role, not size** (`caption`, not `s11`) so a future retune changes values, not call sites. Steps: micro 10 (dense tags), caption 11 (chart ticks, meta lines, small tags), small 12 (secondary text), body 13 (compact list titles), emphasis 14 (card titles in compact rows), stat 20 (stat numbers).
- **20 stays out of the lint scale (decided in apply + /simplify)** — besides StatCard numbers, 20 is BottomNav's icon size and the drop overlay's headline; forcing those into `stat` (or a parallel `icon: 20`) would blur the role names, so they stay literal one-offs and the lint fence covers 10–14 only.
- **One-offs stay literal** (16, 18, 22, 28, 48): icon / hero / empty-art sizes, not text roles. The lint rule only flags values *on* the scale, so they pass without disables.
- **Lint selector:** `Property[key.name='fontSize'] > Literal[value=/^(10|11|12|13|14|20)$/]`-style (numeric `value` matched via esquery attribute; covers `tick={{ fontSize: 11 }}` too). Message: "Use FONT.* from constants/layout". Test files exempt.
- Recharts `tick` props accept the number from `FONT` unchanged.

## Risks / Trade-offs

- [Lint selector misses a template / computed value] → acceptable; grep for `fontSize: [0-9]` in review.
