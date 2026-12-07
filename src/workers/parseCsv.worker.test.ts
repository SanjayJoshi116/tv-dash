// The real parse worker's message protocol (v0.4.221) — the contract fakeParseWorker
// (utils/parseWorker.fixture.ts) stands in for. Runs the module in node: `self` stubbed, its
// onmessage called directly, the posted messages read in order from the spy.
import { describe, it, expect, vi, beforeAll, afterAll, afterEach } from 'vitest'
import { parseSeriesCsv, PARTIAL_ROWS } from '../utils/parseSeriesCsv'
import { VALID_CSV, VALID_ROW, csv, withId } from '../utils/parseSeriesCsv.fixture'
import { rowsCsv } from '../utils/parseWorker.fixture'
import type { ParseWorkerMessage, ParseWorkerRequest, ParseWorkerResult } from './parseCsv.worker'

const postMessage = vi.fn()
let interval = 0

beforeAll(async () => {
  vi.stubGlobal('self', { postMessage })
  interval = (await import('./parseCsv.worker')).PROGRESS_INTERVAL_MS
})
afterEach(() => {
  postMessage.mockReset()
  vi.restoreAllMocks()
})
afterAll(() => vi.unstubAllGlobals())

type Handler = (e: MessageEvent<ParseWorkerRequest>) => Promise<void>

// Sends one request through the worker's onmessage; the messages it posted, in order
async function send(request: ParseWorkerRequest): Promise<ParseWorkerMessage[]> {
  postMessage.mockReset()
  const handler = (self as unknown as { onmessage: Handler }).onmessage
  await handler({ data: request } as MessageEvent<ParseWorkerRequest>)
  return postMessage.mock.calls.map((c) => c[0] as ParseWorkerMessage)
}

// Every call is PROGRESS_INTERVAL_MS after the last: no progress post is throttled away
const advancingClock = () => {
  let t = 0
  vi.spyOn(performance, 'now').mockImplementation(() => (t += interval))
}
const frozenClock = () => vi.spyOn(performance, 'now').mockReturnValue(1_000)

const progresses = (ms: ParseWorkerMessage[]) =>
  ms.flatMap((m) => ('progress' in m ? [m.progress] : []))
const results = (ms: ParseWorkerMessage[]) => ms.filter((m): m is ParseWorkerResult => 'ok' in m)
const partials = (ms: ParseWorkerMessage[]) => ms.filter((m) => 'partial' in m)

// Inputs built once: a small file, one past PARTIAL_ROWS, and exactly PARTIAL_ROWS (BIG without
// its last row, so the 5,000-row text isn't generated twice)
const SMALL = rowsCsv(300)
const BIG = rowsCsv(PARTIAL_ROWS + 1)
const AT_LIMIT = BIG.slice(0, BIG.lastIndexOf('\n'))

describe('parseCsv.worker protocol', () => {
  it('progress 0 first, then whole non-decreasing percents ≤ 100; one result, last', async () => {
    advancingClock()
    const text = SMALL
    const ms = await send(text)
    expect(ms[0]).toEqual({ progress: 0 })
    const ps = progresses(ms)
    expect(ps.length).toBeGreaterThan(1)
    for (const [i, p] of ps.entries()) {
      expect(Number.isInteger(p)).toBe(true)
      expect(p).toBeLessThanOrEqual(100)
      if (i > 0) expect(p).toBeGreaterThanOrEqual(ps.at(i - 1) ?? 0)
    }
    expect(results(ms)).toHaveLength(1)
    expect(ms.at(-1)).toEqual({ ok: true, result: parseSeriesCsv(text) })
  })

  it('a frozen clock: only the forced 0 before the result (100 is not guaranteed)', async () => {
    frozenClock()
    const ms = await send(SMALL)
    expect(ms).toHaveLength(2)
    expect(ms[0]).toEqual({ progress: 0 })
    expect(ms.at(-1)).toMatchObject({ ok: true })
  })

  it('partial rows: once, PARTIAL_ROWS of them, before the result — only when asked for', async () => {
    frozenClock()
    const text = BIG
    const asked = await send({ input: text, partial: true })
    const sent = partials(asked)
    expect(sent).toHaveLength(1)
    expect((sent[0] as { partial: unknown[] }).partial).toHaveLength(PARTIAL_ROWS)
    expect(asked.indexOf(sent[0] as ParseWorkerMessage)).toBeLessThan(asked.length - 1)
    expect(results(asked)).toHaveLength(1)
    expect(asked.at(-1)).toMatchObject({ ok: true })

    expect(partials(await send(text))).toHaveLength(0)
    expect(partials(await send({ input: AT_LIMIT, partial: true }))).toHaveLength(0)
  })

  it('a parser error is the last message, { ok: false, message }, after progress 0', async () => {
    frozenClock()
    const text = 'Foo,Bar\n1,2'
    let expected = ''
    try {
      parseSeriesCsv(text)
    } catch (err) {
      expected = (err as Error).message
    }
    expect(expected).not.toBe('')
    const ms = await send(text)
    expect(ms[0]).toEqual({ progress: 0 })
    expect(ms.at(-1)).toEqual({ ok: false, message: expected })
    expect(results(ms)).toHaveLength(1)
  })

  it('a Blob is read in the worker: the same result as its text', async () => {
    frozenClock()
    const ms = await send(new Blob([VALID_CSV]))
    expect(ms.at(-1)).toEqual({ ok: true, result: parseSeriesCsv(VALID_CSV) })
  })

  it('the result survives structuredClone unchanged (warnings and notices included)', async () => {
    frozenClock()
    const badDate = withId('2', VALID_ROW.replace('2008-01-20', '20/01/2008'))
    const text = csv(VALID_ROW, badDate, '3,Broken Row,en')
    const reply = (await send(text)).at(-1)
    expect(reply).toMatchObject({ ok: true })
    const result = (reply as { result: ReturnType<typeof parseSeriesCsv> }).result
    expect(result.warnings.length).toBeGreaterThanOrEqual(2)
    // Strict: a class instance would come back a plain object (a function would throw)
    expect(structuredClone(result)).toStrictEqual(result)
  })
})
