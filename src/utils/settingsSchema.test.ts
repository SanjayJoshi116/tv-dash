// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest'
import {
  SETTINGS_SCHEMA,
  readSetting,
  readSettingFrom,
  subscribeSetting,
  writeSetting,
  type SettingKey,
} from './settingsSchema'
import { SETTINGS_KEY, SETTINGS_VERSION, resetSettings } from './settings'
import { DEFAULT_FILTERS } from './showFilters'
import { SYSTEM_THEME } from '../themes'

beforeEach(() => localStorage.clear())
afterEach(() => vi.restoreAllMocks())

const stored = () =>
  JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? 'null') as Record<string, unknown>
const store = (obj: unknown) => localStorage.setItem(SETTINGS_KEY, JSON.stringify(obj))

describe('settings schema', () => {
  it("nothing saved → each parser's default", () => {
    for (const key of Object.keys(SETTINGS_SCHEMA) as SettingKey[]) {
      expect(readSetting(key)).toEqual(SETTINGS_SCHEMA[key](undefined))
    }
    expect(readSetting('filters')).toEqual(DEFAULT_FILTERS)
    expect(readSetting('themeName')).toBe(SYSTEM_THEME)
    expect(readSetting('dismissedWarnings')).toBeNull()
  })

  it('a valid value round-trips through writeSetting / readSetting', () => {
    writeSetting('themeName', 'Dracula')
    writeSetting('showsView', 'table')
    writeSetting('dismissedWarnings', 'abc123')
    const filters = { ...DEFAULT_FILTERS, search: 'bad', genres: ['Drama'] }
    writeSetting('filters', filters)
    expect(readSetting('themeName')).toBe('Dracula')
    expect(readSetting('showsView')).toBe('table')
    expect(readSetting('dismissedWarnings')).toBe('abc123')
    expect(readSetting('filters')).toEqual(filters)
    // Merged into one stored object
    expect(stored()).toMatchObject({
      themeName: 'Dracula',
      showsView: 'table',
      dismissedWarnings: 'abc123',
    })
  })

  it('garbage → the default, per key, leaving valid neighbours alone', () => {
    store({
      themeName: 42,
      showsView: 'nope',
      filters: 'x',
      dismissedWarnings: '',
      dashboardLayout: { a: 1 },
      customTheme: 'red',
    })
    for (const key of Object.keys(SETTINGS_SCHEMA) as SettingKey[]) {
      expect(readSetting(key)).toEqual(SETTINGS_SCHEMA[key](undefined))
    }
    store({ themeName: 'Nord', showsView: 7 })
    expect(readSetting('themeName')).toBe('Nord')
    expect(readSetting('showsView')).toBe(SETTINGS_SCHEMA.showsView(undefined))
  })

  it('ratingTiers: fixed by default, relative round-trips, anything else → fixed, reset clears it', () => {
    expect(readSetting('ratingTiers')).toBe('fixed')
    writeSetting('ratingTiers', 'relative')
    expect(readSetting('ratingTiers')).toBe('relative')
    for (const bad of ['Relative', 1, null, { v: 'relative' }]) {
      store({ ratingTiers: bad })
      expect(readSetting('ratingTiers')).toBe('fixed')
    }
    writeSetting('ratingTiers', 'relative')
    resetSettings()
    expect(readSetting('ratingTiers')).toBe('fixed')
  })

  it('unknown stored keys are ignored and kept on write', () => {
    store({ somethingElse: 1 })
    writeSetting('showsView', 'table')
    expect(stored()).toEqual({ somethingElse: 1, showsView: 'table', v: SETTINGS_VERSION })
  })

  it('readSettingFrom reads own keys only', () => {
    const inherited = Object.create({ themeName: 'Dracula' }) as Record<string, unknown>
    expect(readSettingFrom(inherited, 'themeName')).toBe(SYSTEM_THEME)
    expect(readSettingFrom({ themeName: 'Dracula' }, 'themeName')).toBe('Dracula')
  })

  it('blocked storage → defaults, and a write does not throw', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    expect(readSetting('filters')).toEqual(DEFAULT_FILTERS)
    expect(() => writeSetting('showsView', 'table')).not.toThrow()
  })
})

describe('subscribeSetting', () => {
  // Another tab saved the settings (an own write fires no storage event)
  const fire = (newValue: string | null) =>
    window.dispatchEvent(
      new StorageEvent('storage', { key: SETTINGS_KEY, newValue, storageArea: localStorage })
    )

  it('a valid value is delivered as stored', () => {
    const listener = vi.fn()
    const off = subscribeSetting('themeName', listener)
    fire(JSON.stringify({ themeName: 'Dracula' }))
    expect(listener).toHaveBeenCalledWith({ value: 'Dracula', stored: true })
    off()
  })

  it('a missing key (reset / removal) → the default, stored: false', () => {
    const listener = vi.fn()
    const off = subscribeSetting('themeName', listener)
    fire(JSON.stringify({ filters: DEFAULT_FILTERS }))
    fire(null)
    expect(listener).toHaveBeenNthCalledWith(1, { value: SYSTEM_THEME, stored: false })
    expect(listener).toHaveBeenNthCalledWith(2, { value: SYSTEM_THEME, stored: false })
    off()
  })

  it('invalid under a strict parser → not delivered (never looks like a reset)', () => {
    const listener = vi.fn()
    const off = subscribeSetting('themeName', listener)
    fire(JSON.stringify({ themeName: 'No Such Theme' }))
    fire(JSON.stringify({ themeName: 42 }))
    expect(listener).not.toHaveBeenCalled()
    off()
  })

  it('another key saved → the current value is delivered again', () => {
    const listener = vi.fn()
    const off = subscribeSetting('themeName', listener)
    fire(JSON.stringify({ themeName: 'Dracula', showsView: 'table' }))
    fire(JSON.stringify({ themeName: 'Dracula', showsView: 'grid' }))
    expect(listener).toHaveBeenCalledTimes(2)
    expect(listener).toHaveBeenLastCalledWith({ value: 'Dracula', stored: true })
    off()
  })

  it('a lenient key with garbage → its default, stored: true', () => {
    const listener = vi.fn()
    const off = subscribeSetting('showsView', listener)
    fire(JSON.stringify({ showsView: 'nope' }))
    expect(listener).toHaveBeenCalledWith({
      value: SETTINGS_SCHEMA.showsView(undefined),
      stored: true,
    })
    off()
  })

  it('corrupt JSON is ignored; unsubscribe stops delivery', () => {
    const listener = vi.fn()
    const off = subscribeSetting('themeName', listener)
    fire('{not json')
    expect(listener).not.toHaveBeenCalled()
    off()
    fire(JSON.stringify({ themeName: 'Dracula' }))
    expect(listener).not.toHaveBeenCalled()
  })
})
