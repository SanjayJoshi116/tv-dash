import { describe, it, expect, vi, afterEach } from 'vitest'
import { DATA_CHANNEL, isDataMessage, openDataChannel, type DataMessage } from './dataChannel'
import { FakeChannel } from './broadcastChannel.fixture'

afterEach(() => {
  vi.unstubAllGlobals()
  FakeChannel.reset()
})

describe('isDataMessage', () => {
  it('accepts the three messages', () => {
    expect(isDataMessage({ v: 1, type: 'local-opened', name: 'a.csv', openedAt: 5 })).toBe(true)
    expect(isDataMessage({ v: 1, type: 'site-chosen' })).toBe(true)
    expect(isDataMessage({ v: 1, type: 'site-saved', savedAt: 0 })).toBe(true)
  })

  it('rejects anything else', () => {
    for (const bad of [
      null,
      'site-chosen',
      [],
      { type: 'site-chosen' },
      { v: 2, type: 'site-chosen' },
      { v: 1, type: 'other' },
      { v: 1, type: 'local-opened', name: '', openedAt: 1 },
      { v: 1, type: 'local-opened', name: 7, openedAt: 1 },
      { v: 1, type: 'local-opened', name: 'a.csv' },
      { v: 1, type: 'site-saved', savedAt: Number.NaN },
      { v: 1, type: 'site-saved', savedAt: -1 },
      { v: 1, type: 'site-saved', savedAt: '1' },
    ])
      expect(isDataMessage(bad)).toBe(false)
  })
})

describe('openDataChannel', () => {
  it('without BroadcastChannel: posts and closes do nothing', () => {
    vi.stubGlobal('BroadcastChannel', undefined)
    const ch = openDataChannel(() => undefined)
    expect(() => {
      ch.post({ v: 1, type: 'site-chosen' })
      ch.close()
    }).not.toThrow()
  })

  it("delivers another tab's valid messages only, never its own", () => {
    vi.stubGlobal('BroadcastChannel', FakeChannel)
    const gotA: DataMessage[] = []
    const gotB: DataMessage[] = []
    const a = openDataChannel((m) => gotA.push(m))
    openDataChannel((m) => gotB.push(m))
    a.post({ v: 1, type: 'site-saved', savedAt: 3 })
    new FakeChannel(DATA_CHANNEL).postMessage({ v: 1, type: 'nope' })
    expect(gotA).toEqual([])
    expect(gotB).toEqual([{ v: 1, type: 'site-saved', savedAt: 3 }])
  })

  it('after close: nothing is sent or received', () => {
    vi.stubGlobal('BroadcastChannel', FakeChannel)
    const got: DataMessage[] = []
    const a = openDataChannel(() => undefined)
    const b = openDataChannel((m) => got.push(m))
    b.close()
    a.post({ v: 1, type: 'site-chosen' })
    a.close()
    a.post({ v: 1, type: 'site-chosen' })
    expect(got).toEqual([])
    expect(FakeChannel.all.size).toBe(0)
  })
})
