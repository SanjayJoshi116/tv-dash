// The one table of persisted settings (v0.4.107): each key's parser turns whatever is stored — or
// nothing, or garbage — into a valid value (the default when unusable). Read and write settings
// through readSetting / writeSetting; a new persisted setting = a SETTINGS_SCHEMA row.
// settings.ts stays import-free (the theme boot script imports it), so the table lives here.
import { isThemePreference, parseCustomTheme, parseThemePreference } from '../themes'
import { getSettings, parseDismissedWarnings, saveSetting, subscribeSettings } from './settings'
import { parseFilters, parseShowsView } from './showFilters'
import { parseDashboardLayout } from './dashboardLayout'
import { parsePresets } from './filterPresets'
import { lookup } from './lookup'
import { parseRatingTiers } from '../constants/colors'

export const SETTINGS_SCHEMA = {
  filters: parseFilters,
  showsView: parseShowsView,
  filterPresets: parsePresets,
  dashboardLayout: parseDashboardLayout,
  themeName: parseThemePreference,
  customTheme: parseCustomTheme,
  dismissedWarnings: parseDismissedWarnings,
  ratingTiers: parseRatingTiers,
} as const satisfies Record<string, (raw: unknown) => unknown>

export type SettingKey = keyof typeof SETTINGS_SCHEMA
export type SettingValue<K extends SettingKey> = ReturnType<(typeof SETTINGS_SCHEMA)[K]>

// The validated value of one key in a raw settings object
export function readSettingFrom<K extends SettingKey>(
  settings: Record<string, unknown>,
  key: K
): SettingValue<K> {
  const parse = SETTINGS_SCHEMA[key] as (raw: unknown) => SettingValue<K>
  return parse(lookup(settings, key))
}

// The saved value of `key`, validated — the default when nothing usable is stored (or storage is blocked)
export const readSetting = <K extends SettingKey>(key: K): SettingValue<K> =>
  readSettingFrom(getSettings(), key)

// Saves `key` (merged into the stored settings; storage blocked / full → not persisted)
export function writeSetting<K extends SettingKey>(key: K, value: SettingValue<K>): void {
  saveSetting(key, value)
}

// Keys whose stored-but-invalid value must not be treated like a missing one (v0.4.120). Without a
// row here, the lenient SETTINGS_SCHEMA parser decides and every change is delivered. `undefined` =
// invalid. themeName: missing → System (a reset), an unknown name → ignored (keep the current theme).
const STRICT_PARSERS: {
  readonly [K in SettingKey]?: (raw: unknown) => SettingValue<K> | undefined
} = {
  themeName: (raw) => (isThemePreference(raw) ? raw : undefined),
}

// `stored: false` = the key isn't saved at all (a reset / localStorage.clear()); `value` is then the default
export interface SettingUpdate<K extends SettingKey> {
  value: SettingValue<K>
  stored: boolean
}

// Settings were saved by *another* tab: the listener gets `key`'s validated value — on every such
// save, also when another key changed (an own write fires no event, so "unchanged since the last
// event" can't be told apart from "changed back"; callers' setState skips no-op updates). Not
// called for a value that's invalid under a strict parser. Returns unsubscribe. The one cross-tab
// entry point for app code (raw subscribeSettings is lint-fenced).
export function subscribeSetting<K extends SettingKey>(
  key: K,
  listener: (update: SettingUpdate<K>) => void
): () => void {
  return subscribeSettings((settings) => {
    const raw = lookup(settings, key)
    if (raw === undefined) {
      listener({ value: readSettingFrom(settings, key), stored: false })
      return
    }
    const strict = STRICT_PARSERS[key] as
      ((raw: unknown) => SettingValue<K> | undefined) | undefined
    const value = strict ? strict(raw) : readSettingFrom(settings, key)
    if (value !== undefined) listener({ value, stored: true })
  })
}
