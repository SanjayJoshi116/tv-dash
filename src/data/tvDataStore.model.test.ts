// @vitest-environment jsdom
// Model-based race test for the TV data store: random command sequences (boot, opens, switches,
// refreshes, re-reads, reconnects, dispose) while the fast-check scheduler decides when every
// IndexedDB read / write, fetch, parse and file-handle call resolves. Invariants are checked on every
// published change and once everything has settled. A failure prints the seed, the commands and the
// scheduler's resolution order, and shrinks to a minimal case. Hand-written cases for each race found
// live in tvDataStore.test.ts.
import { describe, it, expect, vi, afterEach } from 'vitest'
import fc from 'fast-check'

vi.mock('../utils/csvCache', async () => (await import('./tvDataStore.fixture')).fakeCsvCache)
vi.mock('../utils/parseCsvAsync', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../utils/parseCsvAsync')>()),
  parseCsvAsync: (await import('./tvDataStore.fixture')).fakeParseCsvAsync,
}))

import { createTvDataStore } from './tvDataStore'
import type { OpenFileResult, TvDataState } from '../context/useTvDataContext'
import {
  REMEMBERED_NAME,
  SITE_TEXT_A,
  SITE_TEXT_B,
  csvFile,
  fakeFetch,
  fakeHandle,
  openedName,
  originOf,
  rememberedFile,
  savedSiteCopy,
  setStoreWorld,
  type StoreWorld,
} from './tvDataStore.fixture'

type Cmd =
  | { t: 'open'; handle: boolean; bad: boolean }
  | { t: 'switch' }
  | { t: 'refresh' }
  | { t: 'refetch' }
  | { t: 'refreshLocal' }
  | { t: 'reconnect' }
  | { t: 'siteChanges' }
  | { t: 'dispose' }

// A command, then up to `steps` scheduled tasks released before the next one
interface Step {
  cmd: Cmd
  steps: number
}

interface Init {
  remembered: boolean
  rememberedHandle: boolean
  cached: boolean
}

const cmdArb: fc.Arbitrary<Cmd> = fc.oneof(
  {
    weight: 4,
    arbitrary: fc.record({
      t: fc.constant('open' as const),
      handle: fc.boolean(),
      bad: fc.boolean(),
    }),
  },
  { weight: 3, arbitrary: fc.constant({ t: 'switch' as const }) },
  { weight: 2, arbitrary: fc.constant({ t: 'refresh' as const }) },
  { weight: 1, arbitrary: fc.constant({ t: 'refetch' as const }) },
  { weight: 2, arbitrary: fc.constant({ t: 'refreshLocal' as const }) },
  { weight: 1, arbitrary: fc.constant({ t: 'reconnect' as const }) },
  { weight: 1, arbitrary: fc.constant({ t: 'siteChanges' as const }) },
  { weight: 1, arbitrary: fc.constant({ t: 'dispose' as const }) }
)
const stepsArb = fc.array(fc.record({ cmd: cmdArb, steps: fc.nat({ max: 4 }) }), {
  maxLength: 12,
})
const initArb = fc.record({
  remembered: fc.boolean(),
  rememberedHandle: fc.boolean(),
  cached: fc.boolean(),
})

// What the user chose, in call order: an effective "Use the site's data", or an open (its outcome
// known once settled). Opens publish in call order (a newer open aborts the ones in flight), so the
// last effective choice decides the final source.
type Choice = { kind: 'site' } | { kind: 'open'; name: string; outcome: OpenFileResult | null }

interface Model {
  choices: Choice[]
  // Opened files that a later effective user choice superseded: they must never be published again.
  // A switch counts at once; an open once it resolved 'opened' (a failed open leaves everything as
  // it was — boot, say, then still publishes the remembered file)
  superseded: Set<string>
  // Every user-opened name so far (superseded by the next choice)
  opened: string[]
  disposed: boolean
  // Promises of every action started (settled before the final checks)
  inflight: Promise<unknown>[]
}

const sourceName = (s: TvDataState) => (s.source.kind === 'local' ? s.source.name : s.source.kind)

// Checked on every change the store publishes
function checkStep(s: TvDataState, prev: TvDataState | null, m: Model): string | null {
  if (!['loading', 'error', 'ready'].includes(s.status)) return `unknown status ${s.status}`
  if ('data' in s !== (s.status === 'ready')) return `data exposed while ${s.status}`
  if ('error' in s !== (s.status === 'error')) return `error exposed while ${s.status}`
  if (s.source.kind === 'demo') return 'demo source without ?data=demo'
  // The site's phase agrees with the status (source-phases): data shown → a loaded phase, the error
  // screen → failed, loading → booting
  if (s.source.kind === 'site') {
    const { phase } = s.source
    const want: Record<typeof s.status, readonly string[]> = {
      ready: ['cached-checking', 'stale', 'fresh'],
      error: ['failed'],
      loading: ['booting'],
    }
    if (!want[s.status].includes(phase)) return `site phase ${phase} while ${s.status}`
  }
  if (s.status === 'ready') {
    const want = sourceName(s)
    const bad = s.data.find((row) => originOf(row.tvId) !== want)
    if (bad) return `ready with ${originOf(bad.tvId)} rows while the source is ${want}`
  }
  // A publish (loadedAt changes) of a file a later user choice superseded
  const published = prev !== null && s.loadedAt !== prev.loadedAt
  if (published && s.source.kind === 'local' && m.superseded.has(s.source.name))
    return `superseded ${s.source.name} published`
  return null
}

// The source the last effective choice leads to (null = boot decides)
function expectedSource(m: Model, init: Init): string {
  for (let i = m.choices.length - 1; i >= 0; i--) {
    const c = m.choices[i]
    if (!c) continue
    if (c.kind === 'site') return 'site'
    if (c.outcome?.status === 'opened') return c.name
  }
  return init.remembered ? REMEMBERED_NAME : 'site'
}

async function runModel(init: Init, steps: Step[], s: fc.Scheduler) {
  const world: StoreWorld = {
    s,
    siteText: SITE_TEXT_A,
    cached: init.cached ? savedSiteCopy() : null,
    remembered: null,
  }
  setStoreWorld(world)
  world.remembered = init.remembered ? rememberedFile(init.rememberedHandle) : null
  vi.stubGlobal('fetch', fakeFetch)
  // One tab (Node's real BroadcastChannel would reach a store from an earlier run)
  vi.stubGlobal('BroadcastChannel', undefined)

  const store = createTvDataStore()
  const m: Model = {
    choices: [],
    superseded: new Set(),
    // The remembered file counts as opened: any user choice supersedes it too
    opened: init.remembered ? [REMEMBERED_NAME] : [],
    disposed: false,
    inflight: [],
  }
  let violation: string | null = null
  let prev: TvDataState | null = null
  store.subscribe(() => {
    const snap = store.getSnapshot()
    violation ??= checkStep(snap, prev, m)
    prev = snap
  })
  store.start()
  prev = store.getSnapshot()
  let afterDispose: TvDataState | null = null
  let opens = 0

  const supersedeOpened = (names: readonly string[] = m.opened) => {
    names.forEach((n) => m.superseded.add(n))
  }

  const fire = (cmd: Cmd) => {
    const snap = store.getSnapshot()
    const running = !m.disposed
    switch (cmd.t) {
      case 'open': {
        const name = openedName(++opens, cmd.bad)
        const file = csvFile(name)
        const handle = cmd.handle ? fakeHandle(name) : undefined
        // A rejected-early open (store not running) is no choice
        const choice: Choice = { kind: 'open', name, outcome: null }
        const before = [...m.opened]
        if (running) {
          m.opened.push(name)
          m.choices.push(choice)
        }
        m.inflight.push(
          snap.openFile(file, handle).then((r) => {
            choice.outcome = r
            if (r.status === 'opened') supersedeOpened(before)
          })
        )
        return
      }
      case 'switch':
        // Only does something away from the site's data
        if (running && snap.source.kind !== 'site') {
          supersedeOpened()
          m.choices.push({ kind: 'site' })
        }
        snap.switchToSiteData()
        // (the Undo offer closes at once)
        snap.confirmForget()
        return
      case 'refresh':
        m.inflight.push(snap.refresh())
        return
      case 'refetch':
        snap.refetch()
        return
      case 'refreshLocal':
        m.inflight.push(snap.refreshLocal())
        return
      case 'reconnect':
        m.inflight.push(snap.reconnect())
        return
      case 'siteChanges':
        world.siteText = world.siteText === SITE_TEXT_A ? SITE_TEXT_B : SITE_TEXT_A
        return
      case 'dispose':
        if (!m.disposed) {
          m.disposed = true
          supersedeOpened()
          store.dispose()
          afterDispose = store.getSnapshot()
        }
        return
    }
  }

  try {
    for (const { cmd, steps: n } of steps) {
      fire(cmd)
      for (let i = 0; i < n && s.count() > 0; i++) await s.waitOne()
      if (violation) throw new Error(violation)
    }
    // Settle everything: scheduled tasks, the actions' promises and whenIdle() (real timers may
    // schedule more tasks — the CSV resource's retries — so loop a bounded number of times)
    let idle = false
    void Promise.all([...m.inflight, store.whenIdle()]).then(() => {
      idle = true
    })
    for (let i = 0; !idle && i < 50; i++) {
      await s.waitIdle()
      await new Promise((r) => setTimeout(r, 0))
    }
    if (violation) throw new Error(violation)
    if (!idle) throw new Error('whenIdle() / an action never settled')

    const end = store.getSnapshot()
    if (m.disposed) {
      // Nothing changes after dispose()
      expect(end).toBe(afterDispose)
      expect(end.opening).toBe(false)
      return
    }
    expect(end.opening).toBe(false)
    expect(end.status).toBe('ready')
    expect(sourceName(end)).toBe(expectedSource(m, init))
  } finally {
    store.dispose()
    setStoreWorld(null)
  }
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('tvDataStore (model-based)', () => {
  it('stays consistent under any interleaving of boot, opens, switches, refreshes and re-reads', async () => {
    await fc.assert(fc.asyncProperty(initArb, stepsArb, fc.scheduler(), runModel), {
      numRuns: process.env.CI ? 60 : 200,
      endOnFailure: true,
    })
  }, 60_000)
})
