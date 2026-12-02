## Context

`languageName` is the one seam for language display (comment in `derive.ts` says so). Callers: `languageDistribution` (Statistics chart), `FilterBar` (options + chips), `filterPresets.ts` (preset labels). Show Detail renders `series.language` raw.

## Goals / Non-Goals

**Goals:** a name for every ISO 639 code; junk still readable.

**Non-Goals:** localized names (the UI is fixed English); region subtags (`pt-BR`) beyond what `Intl.DisplayNames` already handles.

## Decisions

- **One module-level instance, created lazily** (`let names: Intl.DisplayNames | null | undefined`): `null` when the constructor is missing or throws (old engines) → uppercase fallback for everything. Created on first use so importing `derive.ts` in node tests costs nothing.
- **Fallback rule:** `of(code)` throws `RangeError` for a syntactically invalid tag (`'x!'`) and returns the input for a well-formed but unknown one (`'qq'`) — both → `code.toUpperCase()`. Compare case-insensitively (`of('QQ')` may return `'qq'`).
- **Fixed `'en'`**, matching every other UI string; never the browser locale.
- **Show Detail:** the tag text becomes the name; `title={series.language}` keeps the code visible on hover.

## Risks / Trade-offs

- [Engine data differs (Node vs browsers) for rare codes] → tests assert only stable ones (`tr` → Turkish, `da` → Danish, `en` → English) plus the two fallbacks.
- [Sort order of language options changes for codes that used to be uppercase] → options are sorted by count already; ties by name — acceptable.
