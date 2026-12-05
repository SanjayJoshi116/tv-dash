import { it, expect, vi, afterEach } from 'vitest'
import {
  createStoreLog,
  extensionOf,
  formatDiagnostics,
  summarizeSource,
  type StoreLogEntry,
} from './storeLog'
import type { DataSource } from '../context/useTvDataContext'

afterEach(() => {
  vi.restoreAllMocks()
})

const SITE: DataSource = { kind: 'site', phase: 'fresh' }
const MINE: DataSource = {
  kind: 'local',
  phase: 'following',
  name: 'my-shows.csv',
  size: 1234,
  openedAt: 1,
}

it('keeps the last `capacity` entries, oldest first', () => {
  const log = createStoreLog({ capacity: 3 })
  for (let i = 1; i <= 5; i++) log.log({ action: `step${i}`, outcome: 'ok' }, SITE)
  expect(log.entries().map((e) => e.action)).toEqual(['step3', 'step4', 'step5'])
  log.log({ action: 'step6', outcome: 'ok' }, SITE)
  expect(log.entries().map((e) => e.action)).toEqual(['step4', 'step5', 'step6'])
})

it('stamps the display epoch, which only nextEpoch() moves on', () => {
  const log = createStoreLog()
  log.log({ action: 'a', outcome: 'ok' }, SITE)
  log.nextEpoch()
  log.log({ action: 'b', outcome: 'ok', ms: 12 }, SITE)
  const [a, b] = log.entries()
  expect(a).toMatchObject({ epoch: 0, ms: null })
  expect(b).toMatchObject({ epoch: 1, ms: 12 })
})

it('echoes to the console only when asked', () => {
  const debug = vi.spyOn(console, 'debug').mockImplementation(() => {})
  createStoreLog().log({ action: 'quiet', outcome: 'ok' }, SITE)
  expect(debug).not.toHaveBeenCalled()
  createStoreLog({ echo: true }).log({ action: 'refresh', outcome: 'ok', ms: 40 }, SITE)
  expect(debug).toHaveBeenCalledTimes(1)
  expect(debug.mock.calls[0]?.[0]).toMatch(/refresh · ok · 40 ms/)
})

it('a source is its kind, phase and extension — never its name', () => {
  expect(summarizeSource(MINE)).toEqual({ kind: 'local', phase: 'following', ext: '.csv' })
  expect(summarizeSource({ ...MINE, name: 'Pasted CSV' })).toEqual({
    kind: 'local',
    phase: 'following',
  })
  expect(summarizeSource(SITE)).toEqual({ kind: 'site', phase: 'fresh' })
  expect(extensionOf('LIST.CSV')).toBe('.csv')
  expect(extensionOf('no-extension')).toBeUndefined()
  expect(extensionOf('weird.name with spaces')).toBeUndefined()
})

it('formatDiagnostics holds version, browser, source, timing and steps — no file name', () => {
  const log = createStoreLog()
  log.log({ action: 'open', outcome: 'opened', ms: 85, bytes: 1234, rows: 12, warnings: 0 }, MINE)
  const text = formatDiagnostics({
    version: '9.9.9',
    browser: 'TestBrowser/1.0',
    source: MINE,
    loadTiming: { origin: 'local', fetchMs: 0, parseMs: 80, worker: true },
    entries: log.entries(),
  })
  expect(text).toContain('TV Dashboard 9.9.9')
  expect(text).toContain('Browser: TestBrowser/1.0')
  expect(text).toContain('Source: local.csv/following')
  expect(text).toContain('parse 80 ms (worker)')
  expect(text).toMatch(/open · opened · 85 ms · local\.csv\/following · rows 12 · warnings 0/)
  expect(text).not.toContain('my-shows')
})

it('an entry has only numbers, fixed words and the source summary', () => {
  const log = createStoreLog()
  log.log({ action: 'publish:local', outcome: 'published', rows: 1 }, MINE)
  const entry: StoreLogEntry | undefined = log.entries()[0]
  expect(Object.keys(entry ?? {}).sort()).toEqual(
    ['action', 'at', 'epoch', 'ms', 'outcome', 'rows', 'source'].sort()
  )
  expect(JSON.stringify(entry)).not.toContain('my-shows')
})
