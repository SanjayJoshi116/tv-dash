import { describe, it, expect } from 'vitest'
import type { DataSource, LocalPhase, SitePhase } from '../context/useTvDataContext'
import {
  SOURCE_EVENTS,
  isFollowing,
  showsSavedCopy,
  transition,
  type SourceEvent,
} from './sourcePhase'

const SITE_PHASES: readonly SitePhase[] = ['booting', 'cached-checking', 'stale', 'fresh', 'failed']
const LOCAL_PHASES: readonly LocalPhase[] = ['ready', 'following', 'needs-permission']

// Every transition that changes the phase; any (phase, event) pair not listed leaves the source as is
const SITE_TABLE: Record<SitePhase, Partial<Record<SourceEvent, SitePhase>>> = {
  booting: { 'load-ok': 'fresh', 'load-failed': 'failed', 'boot-cached': 'cached-checking' },
  'cached-checking': {
    'load-start': 'booting',
    'load-ok': 'fresh',
    'check-ok': 'fresh',
    'check-failed': 'stale',
  },
  stale: {
    'load-start': 'booting',
    'load-ok': 'fresh',
    'check-ok': 'fresh',
    'check-declined': 'cached-checking',
  },
  fresh: { 'load-start': 'booting' },
  failed: { 'load-start': 'booting', 'load-ok': 'fresh' },
}
const LOCAL_TABLE: Record<LocalPhase, Partial<Record<SourceEvent, LocalPhase>>> = {
  ready: { reconnected: 'following' },
  following: { 'permission-needed': 'needs-permission', 'follow-lost': 'ready' },
  'needs-permission': { 'follow-lost': 'ready', reconnected: 'following' },
}

const site = (phase: SitePhase): DataSource => ({ kind: 'site', phase })
const local = (phase: LocalPhase): DataSource => ({
  kind: 'local',
  phase,
  name: 'mine.csv',
  size: 10,
  openedAt: 1,
})

describe('transition (every phase × every event)', () => {
  for (const phase of SITE_PHASES)
    for (const event of SOURCE_EVENTS)
      it(`site ${phase} + ${event}`, () => {
        const from = site(phase)
        const next = SITE_TABLE[phase][event]
        const to = transition(from, event)
        if (next === undefined) expect(to).toBe(from)
        else expect(to).toEqual({ kind: 'site', phase: next })
      })

  for (const phase of LOCAL_PHASES)
    for (const event of SOURCE_EVENTS)
      it(`local ${phase} + ${event}`, () => {
        const from = local(phase)
        const next = LOCAL_TABLE[phase][event]
        const to = transition(from, event)
        if (next === undefined) expect(to).toBe(from)
        // The file's name / size / time are kept
        else expect(to).toEqual({ ...from, phase: next })
      })

  it('the demo set has no transitions', () => {
    const demo: DataSource = { kind: 'demo', phase: 'ready' }
    for (const event of SOURCE_EVENTS) expect(transition(demo, event)).toBe(demo)
  })

  it('lists every event once', () => {
    expect(new Set(SOURCE_EVENTS).size).toBe(SOURCE_EVENTS.length)
  })
})

describe('derived flags', () => {
  it('the saved copy is shown while cached-checking or stale', () => {
    expect(SITE_PHASES.filter((p) => showsSavedCopy(site(p)))).toEqual(['cached-checking', 'stale'])
    expect(LOCAL_PHASES.some((p) => showsSavedCopy(local(p)))).toBe(false)
  })

  it('only a following local file is followed', () => {
    expect(LOCAL_PHASES.filter((p) => isFollowing(local(p)))).toEqual(['following'])
    expect(SITE_PHASES.some((p) => isFollowing(site(p)))).toBe(false)
  })
})
