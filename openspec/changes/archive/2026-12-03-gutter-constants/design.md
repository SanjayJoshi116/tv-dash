## Context

antd `Row`'s `gutter` prop is `Gutter | [Gutter, Gutter]` (mutable tuple). An `as const` object yields `readonly [16, 16]`, which does not type-check against it.

## Goals / Non-Goals

**Goals:** gutters and the 10px step named once; literal gutters fenced.
**Non-Goals:** changing any spacing value; responsive gutters.

## Decisions

- **Type:** `export const GUTTER: Readonly<{ outer: [number, number]; inner: [number, number] }> = Object.freeze({ outer: Object.freeze([16, 16]) as [number, number], … })` — mutable tuple type for antd, frozen at runtime so a stray `push` throws in dev. Alternative (a `gutter()` function returning a fresh tuple) rejected: allocation per render for no gain.
- **`SPACING.inner = 10`** — keeps `SPACING` the one spacing table; name says what it is for rather than inventing a size between `sm` (8) and `md` (12).
- **Lint:** `JSXAttribute[name.name='gutter'] > JSXExpressionContainer > ArrayExpression` → "use GUTTER.*". Skeletons included (they must match their page anyway).
- Raw `10`s are replaced only where they mean "inner gutter spacing" (card-to-card gaps); a `10` that is something else (e.g. `borderRadius: 10`, handled by `theme-card-style`) stays.

## Risks / Trade-offs

- [Mis-classifying a `10`] → each replacement is reviewed by eye; the list is 12 sites.
