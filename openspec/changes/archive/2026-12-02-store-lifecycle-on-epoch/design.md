## Context

The store has `let started = false`, `let disposed = false`, `running = () => started && !disposed`, and `let epoch = new AbortController()` (live from creation). `chooseSource()` aborts the epoch and makes a new one; `dispose()` aborts the epoch and the open controller, clears `opening`, sets `disposed`, disposes the resource. `set()` returns early on `disposed`.

## Goals / Non-Goals

**Goals:** the epoch is the lifecycle signal: aborted before `start()` and after `dispose()`, live in between. Actions ask only `running()` = `!epoch.signal.aborted`.

**Non-Goals:** changing what any action does before start / after dispose; touching the CSV resource's own lifecycle.

## Decisions

- **Initial epoch:** created aborted (`new AbortController()` then `.abort()`). A never-started store has `running()` false, so every action returns early as today.
- **`start()`:** returns early if the epoch is live (already started) or `disposed`; otherwise `epoch = new AbortController()` and boot captures its signal. `started` is removed.
- **One flag stays: `disposed`.** "Never started" and "disposed" both have an aborted epoch; only `start()` (must not boot after dispose) and `set()` (a late callback must not notify after dispose) need to tell them apart. Telling them apart by controller identity would break the CLAUDE.md "no identity checks" rule, so one boolean is the minimum. Two flags + a derived function → one flag.
- **`dispose()`:** `epoch.abort()` with no new epoch, then as today (`openController?.abort()`, clear opening, `disposed = true`, `resource.dispose()`, `listeners.clear()`).
- **`chooseSource()`:** only reached from actions that passed `running()`, so it never revives a disposed store; no extra check.

## Risks / Trade-offs

- [`openFile` before `start()`] → still `superseded` (`running()` false), as today.
- [The idea hoped for no flag at all] → not possible without an identity check; recorded in `Claude_History.md`.
