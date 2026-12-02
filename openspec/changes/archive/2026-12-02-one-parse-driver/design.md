## Context

`parseSeriesCsv` runs `Papa.parse` once, feeds *all* errors to the accumulator first (a fatal quote / delimiter error throws before any row), then every row. `parseSeriesCsvSteps` feeds each step's errors then its row; a fatal error aborts and is rethrown. Required-column and "no valid rows" checks run in `acc.finish`. `parseCsvAsync(text, opts)` posts the string to a per-parse worker (≥ `WORKER_MIN_CHARS`), else parses on the main thread. `openFile` does `file.text()`, parses, publishes, and stores `{ name, size, openedAt, text, lastModified, handle? }` in IndexedDB `source`.

## Goals / Non-Goals

**Goals:** one parse driver with byte-identical results; no main-thread copy of a big local file beyond what IndexedDB itself holds.

**Non-Goals:** streaming the file from disk (`File.stream()`) into Papa — a later idea if 20 MB stops being the cap; transferring the *site* CSV (it arrives as text from `fetch`; `res.arrayBuffer()` could follow the same path, left out to keep `csvFetch`'s HTML sniff on text).

## Decisions

- **Error order parity:** with a fatal error at record N the one-shot path throws the error's message without touching rows; the step path processes rows 0..N-1 first, which can't throw (row problems are warnings) — so the thrown message is the same. The combination to watch — a fatal error *and* a missing required column — also agrees: both throw the quote error (step mode throws it in a step, before `finish` checks columns). Before switching, a temporary script runs both drivers over the 11 parity cases plus `TEST_CSV` and the real CSV (when present) and diffs results / messages; the pinned-output tests then replace the parity test.
- **A Blob in, not a transferred buffer (revised during apply):** `parseCsvAsync(input: string | Blob, opts)`. Transferring an `ArrayBuffer` detaches it, so a worker whose *script* fails to load (the `onerror` fallback to the main thread) would leave nothing to parse. A `Blob` (a `File` is one) posts to the worker by reference — no bytes copied into the JS heap on either side — and stays readable for the fallback. Worker path: `postMessage(blob)`; the worker reads `await blob.text()` (the WHATWG UTF-8 decoder, same as `file.text()` today). Main-thread path: `await blob.text()` then parse. A string input (the site CSV) is posted as before. Size check: `blob.size` (bytes) vs `WORKER_MIN_CHARS` (bytes ≈ chars for this data; the threshold is a heuristic). `openFile` no longer calls `file.text()` itself; its `fetch` timing is then ~0 and the read is part of the parse time.
- **Remembered Blob:** `LocalSource` = `{ …, blob?: Blob, text?: string }` (exactly one). `openFile` stores `{ blob: file }` (a `File` is a Blob — the browser keeps it on disk / in its blob store, not as a JS string). If the put fails, retry with `text` decoded on demand (only on that rare path). Boot: `blob ? await blob.arrayBuffer() : text` → `parseCsvAsync`.
- **What the store keeps:** `publish` needs the text only for the site's saved copy (`origin === 'network'`) and `bytes` for timing — for local / remembered data it gets `bytes` and no text (signature: `text?: string`, `bytes: number`).

## Risks / Trade-offs

- [Blob in IndexedDB unsupported or flaky (older Safari)] → write falls back to text; read accepts both.
- [The load timing of a local open moves from "fetch" to "parse"] → documented; the measures stay comparable between opens.
- [Blob in IndexedDB unsupported (older Safari) or a fake file object that can't be cloned] → write falls back to the decoded text.
