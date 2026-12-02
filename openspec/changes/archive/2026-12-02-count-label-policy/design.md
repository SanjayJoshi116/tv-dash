## Context

`format.ts` (pinned `en-US`) has `formatCount`, `formatDuration` (days ≥ 24 h), `formatRuntime`. Plural rules are inline ternaries; `milestones.ts` already does `${formatCount(n)} ${unit}`. Banner `message` strings are hashed (`dismissedWarnings`) — never reworded.

## Goals / Non-Goals

**Goals:** one count-label helper; formatting helpers in one module; axis / tooltip unit parity.
**Non-Goals:** i18n / `Intl.PluralRules` (English only); changing warning `message` / `detail`.

## Decisions

- **Signature `countLabel(n, [one, many])`** — explicit forms, no suffix guessing ("match" / "matches"). Returns `"1,234 shows"`.
- **Verb agreement stays at the call site** (banner "looks" / "look").
- **Axis helper rounds, never mixes units per tick:** `formatDurationAxis` — `mins >= 1440` → `${formatCount(Math.round(mins / 1440))}d`, else `${formatCount(Math.round(mins / 60))}h`. Recharts picks nice ticks in minutes, so tick values stay monotonic.
- **Moves keep names** (`formatBytes`, `formatLoadTiming`); their tests move with them.

## Risks / Trade-offs

- [e2e asserting exact "N shows" text with ≥ 1,000] → `TEST_CSV` is small; search e2e for raw counts anyway.
- [Banner title wording drift] → the title isn't hashed; only grouping changes.
