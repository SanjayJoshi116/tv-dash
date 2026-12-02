## Why

`useTvDataSource` (≈450 lines before this series, more after `harden-csv-fetch` and `retry-transient-loads`) mixes two jobs: the **fetch lifecycle** of one URL (abort / supersede, timeout, retry with backoff, validators + 304, HTML sniff, refresh de-duplication) and the **TV-specific source switching** (saved copy, remembered local file, demo data, followed file handles, parse + publish). Each fix to one half has to be reasoned about against the other, and the fetch half can't be tested without the whole data hook. Seventh of nine sequential changes from `IDEAS.md` → Hooks; covers P3 "Generic `useCsvResource(url, parse)`". Builds on `harden-csv-fetch` and `retry-transient-loads`, whose behavior it moves, not changes.

## What Changes

- The fetch lifecycle moves into a generic `useCsvResource` hook (plus pure fetch helpers) parameterized by URL and parser: full load with retries, background revalidation with validators, timeouts, stale / superseded detection, one in-flight refresh at a time.
- `useTvDataSource` keeps only source switching and publishing (saved copy, local file, demo, follow / reconnect) and calls the resource for the site's CSV.
- No user-visible behavior changes; every existing `useTvDataSource` test passes unchanged. This is a pure refactor (`skip_specs`), so it carries no spec delta.

## Capabilities

### New Capabilities
<!-- none — pure refactor -->

### Modified Capabilities
<!-- none — pure refactor -->

## Impact

- New `src/utils/csvFetch.ts` (pure: `fetchText(url, { signal, cache, validators })` → text + validators / not-modified, HTML sniff, `HttpError`), new `src/utils/csvResource.ts` (plain `createCsvResource`) + `src/hooks/useCsvResource.ts` (thin wrapper); `src/hooks/useTvDataSource.ts` shrinks; `utils/retry.ts` / `timeoutSignal` reused.
- Tests: new `csvFetch.test.ts`, `csvResource.test.ts` + `useCsvResource.test.ts` (generic parser stub — lifecycle cases moved from / mirrored in `useTvDataSource.test.ts`: stale response ignored, refetch supersedes refresh, concurrent refresh → one request, 304 path, timeout, retry, unmount no-op); `useTvDataSource.test.ts` unchanged and green as the regression net.
- Docs: `CLAUDE.md` (data flow section: who owns what), `IDEAS.md`, `CHANGELOG.md`, version 0.4.85 (no `features.txt` entry beyond the header — nothing user-facing).
