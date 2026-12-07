// Dependency-free (no imports; the lint fence would allow only types/theme.ts): vite.config.ts's
// theme boot script imports SETTINGS_KEY
export const SETTINGS_KEY = 'tvdash-settings'
// Sidebar collapsed state — read/written directly by AppLayout (intentional isolation from
// tvdash-settings); defined here so resetSettings() knows every key the dashboard owns.
export const SIDEBAR_KEY = 'tvdash-sidebar'
// IndexedDB database holding the last loaded CSV (utils/csvCache.ts) — named here, so the reset
// below can delete it without importing anything (this file stays dependency-free)
export const CSV_DB_NAME = 'tvdash'
// Personal notes (utils/notesStore.ts) — a separate database that resetSettings() never deletes:
// notes are user content, like tvdash-personal below
export const NOTES_DB_NAME = 'tvdash-notes'

type Settings = Record<string, unknown>

// Versioned settings (v0.4.108): the stored object carries `v`. MIGRATIONS[i] turns a version-i
// object into version i + 1 (pure, on the raw object without `v`); SETTINGS_VERSION is their count.
// A renamed / reshaped setting = a new step here, so users keep what they saved instead of the
// parser silently falling back to the default. 0 → 1 is the identity (the v0.4.108 shape).
// 1 → 2 (v0.4.155): Shows filters `status: string` ('' = none) → `statuses: string[]`, in the saved
// filters and in every saved view (preset). Plain object code — this file stays import-free.
type Migration = (settings: Settings) => Settings

const isRecord = (v: unknown): v is Settings => !!v && typeof v === 'object' && !Array.isArray(v)

// One stored Filters object: a string `status` becomes `statuses` ([] for ''); the field is removed.
// A non-string status is dropped; anything else (not an object, no `status`) is left for the parser
function migrateStatus(filters: unknown): unknown {
  if (!isRecord(filters) || !('status' in filters)) return filters
  const { status, ...rest } = filters
  if (typeof status !== 'string') return rest
  return { ...rest, statuses: status ? [status] : [] }
}

const MIGRATIONS: readonly Migration[] = [
  (settings) => settings,
  (settings) => {
    const next: Settings = { ...settings }
    if ('filters' in next) next.filters = migrateStatus(next.filters)
    if (Array.isArray(next.filterPresets)) {
      next.filterPresets = next.filterPresets.map((p: unknown) =>
        isRecord(p) && 'filters' in p ? { ...p, filters: migrateStatus(p.filters) } : p
      )
    }
    return next
  },
]
export const SETTINGS_VERSION = MIGRATIONS.length

// The stored object's version: a non-negative integer `v`, anything else (missing, '1', -1) → 0
function storedVersion(raw: Settings): number {
  const v = raw.v
  return typeof v === 'number' && Number.isInteger(v) && v >= 0 ? v : 0
}

/**
 * Stored object → current settings, without `v` (it isn't a setting). Older → each later step in
 * order; newer (an older build reading a newer build's settings) → as stored, never "migrated down".
 * A step that throws → the unmigrated object: the per-key parsers then default whatever is unusable.
 * Pure — reads never write; the next saveSetting persists the migrated form.
 */
export function migrateSettings(
  raw: Settings,
  migrations: readonly Migration[] = MIGRATIONS
): Settings {
  return migrateStored(raw, migrations).settings
}

// migrateSettings plus the version the result is at: the newest one after a full run (or the
// stored one when newer), the stored one when a step threw — so saveSetting never labels an
// unmigrated object as current, and the migration runs again on the next read
export function migrateStored(
  raw: Settings,
  migrations: readonly Migration[] = MIGRATIONS
): { settings: Settings; version: number } {
  const from = storedVersion(raw)
  const rest: Settings = { ...raw }
  delete rest.v
  let settings = rest
  try {
    for (const step of migrations.slice(from)) settings = step({ ...settings })
  } catch {
    return { settings: rest, version: from }
  }
  return { settings, version: Math.max(from, migrations.length) }
}

// Raw stored value → stored object: null (nothing saved) → {}; unparseable / not a plain object → null
function parseStored(raw: string | null): Settings | null {
  if (raw == null) return {}
  try {
    const parsed: unknown = JSON.parse(raw)
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Settings)
      : null
  } catch {
    return null
  }
}

// Raw stored value → current settings (migrated, no `v`); null as parseStored
function parseSettings(raw: string | null): Settings | null {
  const stored = parseStored(raw)
  return stored && migrateSettings(stored)
}

// The stored object as is ({} when nothing usable is stored; throws when storage is blocked)
const readStored = (): Settings => parseStored(localStorage.getItem(SETTINGS_KEY)) ?? {}

export function getSettings(): Settings {
  try {
    return migrateSettings(readStored())
  } catch {
    return {} // storage blocked
  }
}

// Settings saved by *another* tab (browsers fire `storage` only in other documents). The
// listener gets the new settings — {} when they were removed (reset / localStorage.clear()) —
// and is NOT called for a corrupt value, so garbage never looks like a reset. Returns unsubscribe.
export function subscribeSettings(listener: (settings: Settings) => void): () => void {
  // parseSettings: {} on removal and on clear(), null (skipped) for garbage
  return subscribeKey(SETTINGS_KEY, (raw) => parseSettings(raw) ?? undefined, listener)
}

// Another tab wrote `key` in this origin's localStorage (or cleared it — `e.key` null, newValue null):
// the listener gets parse(newValue); `undefined` from parse = unusable value, not called.
function subscribeKey<T>(
  key: string,
  parse: (raw: string | null) => T | undefined,
  listener: (value: T) => void
): () => void {
  const onStorage = (e: StorageEvent) => {
    if (e.key !== key && e.key !== null) return
    try {
      if (e.storageArea !== localStorage) return
    } catch {
      return // storage blocked
    }
    const value = parse(e.newValue)
    if (value !== undefined) listener(value)
  }
  window.addEventListener('storage', onStorage)
  return () => window.removeEventListener('storage', onStorage)
}

// Written with the version the settings are at (migrateStored): the current one — or the stored one when
// it's newer (an older build never relabels a newer build's settings; their unknown keys are kept
// by the spread too) or when a migration step failed
export function saveSetting(key: string, value: unknown): void {
  try {
    const { settings, version } = migrateStored(readStored())
    localStorage.setItem(SETTINGS_KEY, JSON.stringify({ ...settings, [key]: value, v: version }))
  } catch {
    // Storage blocked or full — setting just won't persist.
  }
}

// Saved `dismissedWarnings`: the hash (hashWarnings) of the CSV warning set the user dismissed;
// anything but a non-empty string → null (nothing dismissed)
export function parseDismissedWarnings(raw: unknown): string | null {
  return typeof raw === 'string' && raw !== '' ? raw : null
}

// Clears every key the dashboard owns (never localStorage.clear(): other apps may share the
// origin, e.g. localhost during dev). Each removal in its own try — blocked storage is a no-op.
export function resetSettings(): void {
  for (const key of [SETTINGS_KEY, SIDEBAR_KEY]) {
    try {
      localStorage.removeItem(key)
    } catch {
      // Storage blocked — nothing to clear.
    }
  }
  // The saved copy of the data too. Fire-and-forget: deleteDatabase is queued ahead of any later
  // open, so the reloaded app finds it gone
  try {
    globalThis.indexedDB?.deleteDatabase(CSV_DB_NAME)
  } catch {
    // IndexedDB blocked / missing — nothing to clear.
  }
}

// A raw query segment (`reset`, `reset=1`) names the reset param. Raw on purpose: removing it
// must leave the other params byte-for-byte (URLSearchParams would turn `debug` into `debug=`,
// `%20` into `+`). vite.config.ts's boot script applies the same rule to skip the saved theme.
export const RESET_PARAM = 'reset'
const isResetSegment = (seg: string) => seg.split('=')[0] === RESET_PARAM

// `?reset` escape hatch (main.tsx, before render): clear saved settings, then drop only the
// `reset` param — other params + hash kept, no new history entry. Returns whether it reset.
export function consumeResetParam(
  loc: Pick<Location, 'href'> = location,
  hist: Pick<History, 'state' | 'replaceState'> = history
): boolean {
  const url = new URL(loc.href)
  const segments = url.search.slice(1).split('&')
  if (!segments.some(isResetSegment)) return false
  resetSettings()
  // URL#search's setter keeps existing escapes as they are
  url.search = segments.filter((s) => s && !isResetSegment(s)).join('&')
  hist.replaceState(hist.state, '', url.href)
  return true
}
// Personal notes (favorite / own rating / dropped / notes per show) — user content, not settings:
// its own key, and NOT cleared by resetSettings() (the reset is the escape hatch for broken
// settings; notes are what the user wrote). Raw JSON here; utils/personal.ts validates it.
export const PERSONAL_KEY = 'tvdash-personal'

function parseJson(raw: string | null): unknown {
  if (raw == null) return {}
  try {
    return JSON.parse(raw)
  } catch {
    return undefined
  }
}

// Raw JSON under one key, unvalidated: {} when nothing is stored, it's unparseable or storage is blocked
function readJsonKey(key: string): unknown {
  try {
    return parseJson(localStorage.getItem(key)) ?? {}
  } catch {
    return {}
  }
}

function writeJsonKey(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Storage blocked or full — the value only lasts for this visit.
  }
}

function removeKey(key: string): void {
  try {
    localStorage.removeItem(key)
  } catch {
    // Storage blocked — nothing to remove.
  }
}

export const readPersonalRaw = (): unknown => readJsonKey(PERSONAL_KEY)
// Storage blocked or full → the edit only lasts for this visit
export const writePersonalRaw = (value: unknown): void => writeJsonKey(PERSONAL_KEY, value)
export const removePersonal = (): void => removeKey(PERSONAL_KEY)

// Personal data written by another tab: the raw new value ({} when removed / cleared). Not called
// for unparseable JSON.
export function subscribePersonal(listener: (raw: unknown) => void): () => void {
  return subscribeKey(PERSONAL_KEY, parseJson, listener)
}

// Notes still waiting for their IndexedDB save when the page was hidden / closed (`pagehide` can't
// wait for IndexedDB): { [tvId]: { text, updatedAt } }, folded into IndexedDB on the next load.
// Not cleared by resetSettings (user content).
export const NOTES_PENDING_KEY = 'tvdash-notes-pending'

export const readNotesPendingRaw = (): unknown => readJsonKey(NOTES_PENDING_KEY)
// Storage blocked or full → the IndexedDB save may still complete
export const writeNotesPendingRaw = (value: unknown): void => writeJsonKey(NOTES_PENDING_KEY, value)
export const removeNotesPending = (): void => removeKey(NOTES_PENDING_KEY)

// When personal data was last exported, last reminded about, and whether the browser was asked to
// keep storage: { lastExportAt?, remindedAt?, persistAsked? }. Describes the personal data, so it
// lives and dies with it: NOT cleared by resetSettings(), removed by "Delete my notes…". Raw JSON
// here; utils/personal.ts (parseBackupRecord) validates it.
export const PERSONAL_BACKUP_KEY = 'tvdash-personal-backup'

export const readPersonalBackupRaw = (): unknown => readJsonKey(PERSONAL_BACKUP_KEY)
export const writePersonalBackupRaw = (value: unknown): void =>
  writeJsonKey(PERSONAL_BACKUP_KEY, value)
export const removePersonalBackup = (): void => removeKey(PERSONAL_BACKUP_KEY)

// The backup record written by another tab ({} when removed). This tab's own writers re-read it
export function subscribePersonalBackup(listener: (raw: unknown) => void): () => void {
  return subscribeKey(PERSONAL_BACKUP_KEY, parseJson, listener)
}
