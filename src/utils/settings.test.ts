// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest'
import {
  NOTES_PENDING_KEY,
  PERSONAL_KEY,
  SIDEBAR_KEY,
  readNotesPendingRaw,
  removeNotesPending,
  writeNotesPendingRaw,
  consumeResetParam,
  getSettings,
  migrateSettings,
  migrateStored,
  SETTINGS_VERSION,
  parseDismissedWarnings,
  readPersonalRaw,
  resetSettings,
  saveSetting,
  subscribePersonal,
  subscribeSettings,
  writePersonalRaw,
} from './settings'

beforeEach(() => localStorage.clear())
afterEach(() => vi.restoreAllMocks())

function seed() {
  localStorage.setItem('tvdash-settings', JSON.stringify({ themeName: 'Dracula' }))
  localStorage.setItem(SIDEBAR_KEY, 'true')
  localStorage.setItem('other-app', 'keep')
}

// What another tab's write looks like here (jsdom never fires `storage` for its own writes)
function fire(init: StorageEventInit) {
  window.dispatchEvent(new StorageEvent('storage', { storageArea: localStorage, ...init }))
}

describe('resetSettings', () => {
  it('clears both dashboard keys and leaves unrelated keys', () => {
    seed()
    resetSettings()
    expect(localStorage.getItem('tvdash-settings')).toBeNull()
    expect(localStorage.getItem(SIDEBAR_KEY)).toBeNull()
    expect(localStorage.getItem('other-app')).toBe('keep')
  })

  it('survives throwing storage, still trying every key', () => {
    const remove = vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError')
    })
    expect(() => resetSettings()).not.toThrow()
    expect(remove).toHaveBeenCalledTimes(2)
  })
})

describe('consumeResetParam', () => {
  function run(href: string) {
    const hist = { state: { idx: 0 }, replaceState: vi.fn() }
    const didReset = consumeResetParam({ href }, hist)
    return { didReset, hist }
  }

  it('?reset → resets and drops the param', () => {
    seed()
    const { didReset, hist } = run('http://x.test/shows?reset')
    expect(didReset).toBe(true)
    expect(localStorage.getItem('tvdash-settings')).toBeNull()
    expect(hist.replaceState).toHaveBeenCalledWith({ idx: 0 }, '', 'http://x.test/shows')
  })

  it('?reset&foo=1 → keeps the other params', () => {
    const { hist } = run('http://x.test/shows?reset&foo=1')
    expect(hist.replaceState).toHaveBeenCalledWith({ idx: 0 }, '', 'http://x.test/shows?foo=1')
  })

  it('keeps the hash', () => {
    const { hist } = run('http://x.test/stats?foo=1&reset=1#top')
    expect(hist.replaceState).toHaveBeenCalledWith({ idx: 0 }, '', 'http://x.test/stats?foo=1#top')
  })

  it('other params stay byte-for-byte (bare flags, escapes, +)', () => {
    const { hist } = run('http://x.test/shows?reset&debug&q=a%20b&r=c+d')
    expect(hist.replaceState).toHaveBeenCalledWith(
      { idx: 0 },
      '',
      'http://x.test/shows?debug&q=a%20b&r=c+d'
    )
  })

  it('a param that only starts with reset is not reset', () => {
    const { didReset } = run('http://x.test/?resetting=1')
    expect(didReset).toBe(false)
  })

  it('?foo=1 → no-op', () => {
    seed()
    const { didReset, hist } = run('http://x.test/shows?foo=1')
    expect(didReset).toBe(false)
    expect(hist.replaceState).not.toHaveBeenCalled()
    expect(localStorage.getItem('tvdash-settings')).not.toBeNull()
  })

  it('blocked storage still strips the param', () => {
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError')
    })
    const { didReset, hist } = run('http://x.test/?reset')
    expect(didReset).toBe(true)
    expect(hist.replaceState).toHaveBeenCalledWith({ idx: 0 }, '', 'http://x.test/')
  })
})

describe('subscribeSettings', () => {
  it('passes the new settings on a tvdash-settings change', () => {
    const listener = vi.fn()
    const unsubscribe = subscribeSettings(listener)
    fire({ key: 'tvdash-settings', newValue: JSON.stringify({ themeName: 'Dracula' }) })
    expect(listener).toHaveBeenCalledExactlyOnceWith({ themeName: 'Dracula' })
    unsubscribe()
  })

  it('ignores other keys and other storage areas', () => {
    const listener = vi.fn()
    const unsubscribe = subscribeSettings(listener)
    fire({ key: 'other-app', newValue: '{}' })
    fire({ key: SIDEBAR_KEY, newValue: 'true' })
    fire({ key: 'tvdash-settings', newValue: '{}', storageArea: sessionStorage })
    expect(listener).not.toHaveBeenCalled()
    unsubscribe()
  })

  it('a corrupt or non-object value is ignored (listener not called)', () => {
    const listener = vi.fn()
    const unsubscribe = subscribeSettings(listener)
    for (const newValue of ['{not json', '42', '"Dracula"', '[1]', 'null'])
      fire({ key: 'tvdash-settings', newValue })
    expect(listener).not.toHaveBeenCalled()
    unsubscribe()
  })

  it('removed settings (reset) or localStorage.clear() → {}', () => {
    const listener = vi.fn()
    const unsubscribe = subscribeSettings(listener)
    fire({ key: 'tvdash-settings', newValue: null })
    fire({ key: null })
    expect(listener.mock.calls).toEqual([[{}], [{}]])
    unsubscribe()
  })

  it('unsubscribe stops calls', () => {
    const listener = vi.fn()
    subscribeSettings(listener)()
    fire({ key: 'tvdash-settings', newValue: '{}' })
    expect(listener).not.toHaveBeenCalled()
  })
})

describe('saveSetting', () => {
  it("keeps another tab's change made since this tab loaded", () => {
    localStorage.setItem('tvdash-settings', JSON.stringify({ themeName: 'Default Light' }))
    // another tab writes the theme directly
    localStorage.setItem('tvdash-settings', JSON.stringify({ themeName: 'Dracula' }))
    saveSetting('filters', { search: 'x' })
    expect(getSettings()).toEqual({ themeName: 'Dracula', filters: { search: 'x' } })
  })
})

describe('parseDismissedWarnings', () => {
  it('a non-empty string → itself; anything else → null', () => {
    expect(parseDismissedWarnings('a1b2c3d4')).toBe('a1b2c3d4')
    for (const bad of [undefined, null, '', 42, {}, ['x'], true])
      expect(parseDismissedWarnings(bad)).toBeNull()
  })
})

describe('personal storage', () => {
  it('is its own key and survives resetSettings', () => {
    writePersonalRaw({ '1': { favorite: true, updatedAt: 1 } })
    resetSettings()
    expect(readPersonalRaw()).toEqual({ '1': { favorite: true, updatedAt: 1 } })
    expect(localStorage.getItem(PERSONAL_KEY)).not.toBeNull()
  })

  it('reads {} for nothing stored and undefined-free for corrupt JSON', () => {
    expect(readPersonalRaw()).toEqual({})
    localStorage.setItem(PERSONAL_KEY, '{oops')
    expect(readPersonalRaw()).toEqual({})
  })

  it('subscribePersonal: other-tab writes and removal, corrupt ignored', () => {
    const listener = vi.fn()
    const off = subscribePersonal(listener)
    const fire = (newValue: string | null, key: string | null = PERSONAL_KEY) =>
      window.dispatchEvent(
        new StorageEvent('storage', { key, newValue, storageArea: localStorage })
      )
    fire('{"2":{"dropped":true,"updatedAt":3}}')
    fire('{oops')
    fire(null)
    fire('{}', 'tvdash-settings')
    expect(listener.mock.calls).toEqual([[{ '2': { dropped: true, updatedAt: 3 } }], [{}]])
    off()
    fire('{}')
    expect(listener).toHaveBeenCalledTimes(2)
  })
})

describe('pending notes key', () => {
  it('round-trips and survives resetSettings', () => {
    writeNotesPendingRaw({ '1': { text: 'x', updatedAt: 1 } })
    resetSettings()
    expect(readNotesPendingRaw()).toEqual({ '1': { text: 'x', updatedAt: 1 } })
    removeNotesPending()
    expect(localStorage.getItem(NOTES_PENDING_KEY)).toBeNull()
  })
})

describe('versioned settings', () => {
  const raw = () =>
    JSON.parse(localStorage.getItem('tvdash-settings') ?? 'null') as Record<string, unknown>

  it('unversioned → read as version 1 with the same keys; `v` is never a setting', () => {
    localStorage.setItem('tvdash-settings', JSON.stringify({ themeName: 'Dracula' }))
    expect(getSettings()).toEqual({ themeName: 'Dracula' })
    expect(raw()).toEqual({ themeName: 'Dracula' }) // reading never writes
    saveSetting('showsView', 'table')
    expect(raw()).toEqual({ themeName: 'Dracula', showsView: 'table', v: SETTINGS_VERSION })
    expect(getSettings()).toEqual({ themeName: 'Dracula', showsView: 'table' })
  })

  it('applies later steps in order, from the stored version', () => {
    const steps = [
      (s: Record<string, unknown>) => s,
      ({ theme, ...rest }: Record<string, unknown>) => ({ ...rest, themeName: theme }), // 1 → 2: rename
      (s: Record<string, unknown>) => ({ ...s, themeName: `${String(s.themeName)}!` }), // 2 → 3
    ]
    expect(migrateSettings({ theme: 'Nord', v: 1 }, steps)).toEqual({ themeName: 'Nord!' })
    expect(migrateSettings({ themeName: 'Nord', v: 2 }, steps)).toEqual({ themeName: 'Nord!' })
    expect(migrateSettings({ theme: 'Nord' }, steps)).toEqual({ themeName: 'Nord!' }) // no v = 0
  })

  it('a bad `v` counts as 0', () => {
    const steps = [(s: Record<string, unknown>) => ({ ...s, stamped: true })]
    for (const v of [-1, '1', 1.5, null])
      expect(migrateSettings({ v }, steps)).toEqual({ stamped: true })
  })

  it('a newer version is read as stored and keeps its version and keys on save', () => {
    localStorage.setItem(
      'tvdash-settings',
      JSON.stringify({ futureKey: 1, themeName: 'Nord', v: SETTINGS_VERSION + 1 })
    )
    expect(getSettings()).toEqual({ futureKey: 1, themeName: 'Nord' })
    saveSetting('showsView', 'table')
    expect(raw()).toEqual({
      futureKey: 1,
      themeName: 'Nord',
      showsView: 'table',
      v: SETTINGS_VERSION + 1,
    })
  })

  it('the version: newest after a full run, stored when newer, stored when a step threw', () => {
    const steps = [
      (x: Record<string, unknown>) => x,
      (x: Record<string, unknown>) => ({ ...x, renamed: true }),
    ]
    expect(migrateStored({ v: 0 }, steps)).toEqual({ settings: { renamed: true }, version: 2 })
    expect(migrateStored({ v: 5, a: 1 }, steps)).toEqual({ settings: { a: 1 }, version: 5 })
    const throwing = [
      (x: Record<string, unknown>) => x,
      () => {
        throw new Error('bad step')
      },
    ]
    // Never labelled as migrated: the step runs again next time
    expect(migrateStored({ v: 1, a: 1 }, throwing)).toEqual({ settings: { a: 1 }, version: 1 })
  })

  it('a throwing step → the unmigrated object', () => {
    const steps = [
      () => {
        throw new Error('bad step')
      },
    ]
    expect(migrateSettings({ themeName: 'Nord' }, steps)).toEqual({ themeName: 'Nord' })
  })

  it('subscribers get migrated settings without `v`', () => {
    const listener = vi.fn()
    const off = subscribeSettings(listener)
    fire({
      key: 'tvdash-settings',
      newValue: JSON.stringify({ themeName: 'Nord', v: SETTINGS_VERSION }),
    })
    expect(listener).toHaveBeenCalledWith({ themeName: 'Nord' })
    off()
  })
})

describe('settings migration 1 → 2: single status → statuses', () => {
  it('saved filters: a status becomes a one-item list, an empty one no list entry', () => {
    expect(migrateSettings({ filters: { genres: ['Drama'], status: 'Ended' }, v: 1 })).toEqual({
      filters: { genres: ['Drama'], statuses: ['Ended'] },
    })
    expect(migrateSettings({ filters: { status: '' }, v: 1 })).toEqual({
      filters: { statuses: [] },
    })
  })

  it('missing or odd shapes are left for the parsers', () => {
    expect(migrateSettings({ filters: { genres: [] }, v: 1 })).toEqual({ filters: { genres: [] } })
    expect(migrateSettings({ filters: 'junk', v: 1 })).toEqual({ filters: 'junk' })
    expect(migrateSettings({ filters: { status: 7 }, v: 1 })).toEqual({ filters: {} })
    expect(migrateSettings({ themeName: 'Nord', v: 1 })).toEqual({ themeName: 'Nord' })
  })

  it('every saved view (preset) is migrated', () => {
    const filterPresets = [
      { name: 'Canceled', filters: { status: 'Canceled' } },
      { name: 'All', filters: { status: '' } },
      { name: 'No status', filters: { genres: ['Crime'] } },
      'junk',
    ]
    expect(migrateSettings({ filterPresets, v: 1 })).toEqual({
      filterPresets: [
        { name: 'Canceled', filters: { statuses: ['Canceled'] } },
        { name: 'All', filters: { statuses: [] } },
        { name: 'No status', filters: { genres: ['Crime'] } },
        'junk',
      ],
    })
  })

  it('unversioned settings run both steps', () => {
    expect(migrateSettings({ filters: { status: 'Ended' } })).toEqual({
      filters: { statuses: ['Ended'] },
    })
  })
})
