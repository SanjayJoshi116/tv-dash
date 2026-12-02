// The one table of persisted settings (v0.4.107): each key's parser turns whatever is stored — or
// nothing, or garbage — into a valid value (the default when unusable). Read and write settings
// through readSetting / writeSetting; a new persisted setting = a SETTINGS_SCHEMA row.
// settings.ts stays import-free (the theme boot script imports it), so the table lives here.
import { parseCustomTheme, parseThemePreference } from '../themes'
import { getSettings, parseDismissedWarnings, saveSetting } from './settings'
import { parseFilters, parseShowsView } from './showFilters'
import { parseDashboardLayout } from './dashboardLayout'
import { parsePresets } from './filterPresets'
import { lookup } from './lookup'

export const SETTINGS_SCHEMA = {
  filters: parseFilters,
  showsView: parseShowsView,
  filterPresets: parsePresets,
  dashboardLayout: parseDashboardLayout,
  themeName: parseThemePreference,
  customTheme: parseCustomTheme,
  dismissedWarnings: parseDismissedWarnings,
} as const satisfies Record<string, (raw: unknown) => unknown>

export type SettingKey = keyof typeof SETTINGS_SCHEMA
export type SettingValue<K extends SettingKey> = ReturnType<(typeof SETTINGS_SCHEMA)[K]>

// The validated value of one key in a settings object (e.g. the one a subscribeSettings listener gets)
export function readSettingFrom<K extends SettingKey>(settings: Record<string, unknown>, key: K): SettingValue<K> {
  const parse = SETTINGS_SCHEMA[key] as (raw: unknown) => SettingValue<K>
  return parse(lookup(settings, key))
}

// The saved value of `key`, validated — the default when nothing usable is stored (or storage is blocked)
export const readSetting = <K extends SettingKey>(key: K): SettingValue<K> => readSettingFrom(getSettings(), key)

// Saves `key` (merged into the stored settings; storage blocked / full → not persisted)
export function writeSetting<K extends SettingKey>(key: K, value: SettingValue<K>): void {
  saveSetting(key, value)
}
