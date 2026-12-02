// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest'
import { SETTINGS_SCHEMA, readSetting, readSettingFrom, writeSetting, type SettingKey } from './settingsSchema'
import { SETTINGS_KEY } from './settings'
import { DEFAULT_FILTERS } from './showFilters'
import { SYSTEM_THEME } from '../themes'

beforeEach(() => localStorage.clear())
afterEach(() => vi.restoreAllMocks())

const stored = () => JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? 'null') as Record<string, unknown>
const store = (obj: unknown) => localStorage.setItem(SETTINGS_KEY, JSON.stringify(obj))

describe('settings schema', () => {
  it('nothing saved → each parser\'s default', () => {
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
    expect(stored()).toMatchObject({ themeName: 'Dracula', showsView: 'table', dismissedWarnings: 'abc123' })
  })

  it('garbage → the default, per key, leaving valid neighbours alone', () => {
    store({ themeName: 42, showsView: 'nope', filters: 'x', dismissedWarnings: '', dashboardLayout: { a: 1 }, customTheme: 'red' })
    for (const key of Object.keys(SETTINGS_SCHEMA) as SettingKey[]) {
      expect(readSetting(key)).toEqual(SETTINGS_SCHEMA[key](undefined))
    }
    store({ themeName: 'Nord', showsView: 7 })
    expect(readSetting('themeName')).toBe('Nord')
    expect(readSetting('showsView')).toBe(SETTINGS_SCHEMA.showsView(undefined))
  })

  it('unknown stored keys are ignored and kept on write', () => {
    store({ somethingElse: 1 })
    writeSetting('showsView', 'table')
    expect(stored()).toEqual({ somethingElse: 1, showsView: 'table', v: 1 })
  })

  it('readSettingFrom reads own keys only', () => {
    const inherited = Object.create({ themeName: 'Dracula' }) as Record<string, unknown>
    expect(readSettingFrom(inherited, 'themeName')).toBe(SYSTEM_THEME)
    expect(readSettingFrom({ themeName: 'Dracula' }, 'themeName')).toBe('Dracula')
  })

  it('blocked storage → defaults, and a write does not throw', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('blocked') })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('blocked') })
    expect(readSetting('filters')).toEqual(DEFAULT_FILTERS)
    expect(() => writeSetting('showsView', 'table')).not.toThrow()
  })
})
