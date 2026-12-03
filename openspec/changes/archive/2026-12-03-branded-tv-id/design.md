## Context

The route `/shows/:id` → `ShowDetailPage` reads `useParams().id` (already decoded) and resolves via `findShow(data, id)`; non-canonical ids (`'012'`) are rejected today in `findShow` / the parser (`TV ID` must be a canonical positive integer). Personal data is keyed by the canonical string.

## Goals / Non-Goals

**Goals:** a number that is not a parsed TV ID can't reach id-keyed APIs; one tested route-param parser.
**Non-Goals:** branding other numbers (counts, years); changing URL or storage formats.

## Decisions

- **Two constructors only:** parser `asTvId` (module-private) and exported `parseTvId` (string → `TvId | null`). Tests use `tvId(n)` from `series.fixture.ts` (lint-fenced from app code like other test helpers).
- **`findShow(data, id: string | undefined)`** keeps its signature (route-facing) and calls `parseTvId` first — the one place the old inline parse lived moves there.
- **Template strings:** `` `/shows/${tvId}` `` still type-checks (a branded number interpolates); the route-type change (`typed-routes`, next) narrows that further.
- **Personal data:** `personalKey(id: TvId): string` = `String(id)`; `lookup(personal, personalKey(id))` everywhere. Stored keys stay as written.

## Risks / Trade-offs

- [Brand erased at runtime: JSON / IndexedDB values come back as `number`] → nothing reads a `TvId` from storage except via `parseTvId` on strings; documented.
- [Arithmetic on ids (`tvId + 1`) yields `number`] → intended; no code does it.
