## Context

`publish(input, parsed, validators, origin, at, timing?)`: records `recordLoad(t, timing.fetch.start, csvSize(input))`, marks data shown, applies rows / warnings, sets `fromCache`, then — for `origin === 'network' && typeof input === 'string'` — writes the new text or confirms the same one (tracking `savedTextAt` / `textWriteAt`). Callers: the resource's `onLoaded` (text string), `apply` (saved copy string, local Blob or string, demo string), `openFile` (File).

## Goals / Non-Goals

**Goals:** `publish` deals only with published state + the measure; the size comes with the timing; the saved copy is written where the site text arrives.

**Non-Goals:** changing what is measured or when the saved copy is written / confirmed.

## Decisions

- **Size source (changed during apply):** the callers supply it — `onLoaded` `text.length` (a string by type, parsed or not), `apply` `csvSize(input)`, `openFile` `file.size`. Putting `bytes` in `parseCsvAsync`'s result was the first plan, but it would change a result type that tests compare with `parseSeriesCsv`'s, and a 304 has no parse at all; the callers already hold the input.
- **Timing shape:** `PublishTiming = { fetch, parseMs, worker, bytes }` (module level), required; `publish` calls `recordLoad(t, fetch.start, bytes)`.
- **Saved copy:** `saveSiteCopy(text, changed, validators, at)` holds today's branch verbatim (`savedTextAt` / `textWriteAt` logic, tracked by `whenIdle`). `onLoaded` calls `publish(...)` then `saveSiteCopy(loaded.text, loaded.parsed !== null, ...)` — same order as today (state published first, write fired after).

## Risks / Trade-offs

- [`bytes` = UTF-16 length for strings vs byte size for Blobs] → same as today's `csvSize`; unchanged semantics.
- [Order of publish vs write changes subtly] → both stay synchronous in one callback; the write is fire-and-forget as before.
