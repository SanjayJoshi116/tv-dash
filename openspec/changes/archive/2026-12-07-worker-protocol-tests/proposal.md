## Why

The CSV parse worker (`src/workers/parseCsv.worker.ts`) never runs in a unit test: every worker-path test drives `fakeParseWorker` (`src/utils/parseWorker.fixture.ts`), a re-implementation of its protocol that already differs from it (the fake emits a fixed progress list ending at 100 before it parses; the real worker posts 0, then throttled whole percents interleaved with the partial rows, and 100 is not guaranteed). The real `onmessage` runs only in one e2e case, which checks the chip's text format, not the message order. A change to the worker (or a non-cloneable value in `ParseResult`) could break big-file opens with every unit test green. The only `src/workers/` idea left in `docs/IDEAS.md` after the 2026-12-06 feasibility pass.

Feasibility (checked 2026-12-06): the worker module's only import-time effect is assigning `self.onmessage`, so a node-env test can stub `self` and import it; `performance.now()` and `Blob.text()` exist in node; `parseCsvAsync` already accepts progress / partial in any order, so pinning the real order needs no app change.

## What Changes

- New `src/workers/parseCsv.worker.test.ts` (node env): stubs `self`, imports the worker, calls `self.onmessage` and pins the protocol: progress 0 first, then whole, non-decreasing percents; partial exactly once and only when asked for with more than `PARTIAL_ROWS` rows; exactly one result, last; a parser error as `{ ok: false, message }`; a `Blob` input read in the worker; the result survives `structuredClone` unchanged.
- `fakeParseWorker` follows what the test pins: its default progress no longer ends at 100, and its header comment states the real order, so no test silently relies on a 100 % message or on progress before partial.
- The e2e "a big file shows how far its background parse has got" case: its comment says "1 MB worker threshold" (500 KB since 0.4.118); fix the comment, and shrink the file from ~5 MB to ~600 KB (and drop `test.slow()`) only if the chip is still recorded reliably.
- Test only: no app behavior change.

## Capabilities

### New Capabilities
<!-- none -->

### Modified Capabilities
<!-- none (test-only; skip_specs) -->

## Impact

- New `src/workers/parseCsv.worker.test.ts`; `src/utils/parseWorker.fixture.ts` (default progress, comment); `e2e/data-source.spec.ts` (one case's size / comment).
- Existing users of `fakeParseWorker`'s default progress (`parseCsvAsync.test.ts`, which passes `[0, 40, 100]` explicitly in places) are checked; tests that pass their own list are unaffected.
- If the new test finds a real worker bug, it is fixed in `parseCsv.worker.ts` with the test as its regression case (else a `docs/BUG_BACKLOG.md` entry).
- Docs: `docs/Claude_History.md`, `CHANGELOG.md`, `docs/features.txt` header, `docs/BUG_BACKLOG.md` header, `docs/IDEAS.md` "Last updated", `docs/IDEAS.md` (remove `src/workers/` P2 "Test the real worker, not only its stand-in"; the section closes), version 0.4.221 (`package.json` → the CLAUDE.md lock-file command).
