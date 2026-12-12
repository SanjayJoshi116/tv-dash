import type { TvSeries, TvId } from '../types/series'
import {
  PERSONAL_NOTES_MAX,
  type BackupRecord,
  type MineFilter,
  type PersonalData,
  type PersonalEntry,
  type PersonalPatch,
} from '../types/personal'
import { lookup } from './lookup'
import { parseTvId } from './tvId'
import { BACKUP_REMIND_CHANGES, BACKUP_REMIND_DAYS } from '../constants/backup'
import { DAY_MS, countLabel, formatRelativeDays } from './format'

// Pure helpers for personal data: validation of untrusted stored / imported values, edits, merge,
// export. Storage lives in settings.ts (raw JSON), state in PersonalProvider.

const empty = (): Record<string, PersonalEntry> =>
  Object.create(null) as Record<string, PersonalEntry>

const isRating = (v: unknown): v is number =>
  typeof v === 'number' && Number.isInteger(v) && v >= 1 && v <= 10

// One entry, field by field: invalid fields dropped, notes truncated, nothing set → null
function parseEntry(raw: unknown): PersonalEntry | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const r = raw as Record<string, unknown>
  const entry: PersonalEntry = {
    updatedAt: typeof r.updatedAt === 'number' && Number.isFinite(r.updatedAt) ? r.updatedAt : 0,
  }
  if (r.favorite === true) entry.favorite = true
  if (isRating(r.myRating)) entry.myRating = r.myRating
  if (r.dropped === true) entry.dropped = true
  if (typeof r.notes === 'string' && r.notes.trim() !== '')
    entry.notes = r.notes.slice(0, PERSONAL_NOTES_MAX)
  return hasContent(entry) ? entry : null
}

const hasContent = (e: PersonalEntry) =>
  e.favorite === true || e.myRating != null || e.dropped === true || e.notes != null

// Untrusted stored value → personal data. Non-object → {}; keys must be canonical TV IDs (so
// `constructor` / `__proto__` / `01` never become entries); each entry validated on its own.
export function parsePersonal(raw: unknown): PersonalData {
  const out = empty()
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out
  for (const [key, value] of Object.entries(raw)) {
    if (parseTvId(key) == null) continue
    const entry = parseEntry(value)
    if (entry) out[key] = entry
  }
  return out
}

// No personal data (nothing marked): every positive Mine value matches nothing, Not dropped matches all
export const NO_PERSONAL: PersonalData = Object.freeze(parsePersonal({}))

// The entry for a show (undefined when it has none)
export function personalEntry(data: PersonalData, tvId: TvId): PersonalEntry | undefined {
  return lookup(data, String(tvId))
}

// An entry after an edit (null = nothing left → delete it)
export function applyPatch(
  current: PersonalEntry | undefined,
  patch: PersonalPatch,
  now: number
): PersonalEntry | null {
  const next: PersonalEntry = { ...current, updatedAt: now }
  if (patch.favorite !== undefined) {
    if (patch.favorite) next.favorite = true
    else delete next.favorite
  }
  if (patch.myRating !== undefined) {
    if (patch.myRating != null && isRating(patch.myRating)) next.myRating = patch.myRating
    else delete next.myRating
  }
  if (patch.dropped !== undefined) {
    if (patch.dropped) next.dropped = true
    else delete next.dropped
  }
  if (patch.notes !== undefined) {
    const notes = patch.notes.slice(0, PERSONAL_NOTES_MAX)
    if (notes.trim() !== '') next.notes = notes
    else delete next.notes
  }
  return hasContent(next) ? next : null
}

// A copy of `data` with one show's entry replaced (null = removed)
export function withEntry(
  data: PersonalData,
  tvId: TvId,
  entry: PersonalEntry | null
): PersonalData {
  const out = Object.assign(empty(), data)
  if (entry) out[String(tvId)] = entry
  else delete out[String(tvId)]
  return out
}

// Import: per show, the more recently edited entry wins (ties keep the current one)
export function mergePersonal(
  current: PersonalData,
  incoming: PersonalData
): { data: PersonalData; added: number; updated: number } {
  const out = Object.assign(empty(), current)
  let added = 0
  let updated = 0
  for (const [key, entry] of Object.entries(incoming)) {
    const mine = lookup(current, key)
    if (!mine) {
      out[key] = entry
      added++
    } else if (entry.updatedAt > mine.updatedAt) {
      out[key] = entry
      updated++
    }
  }
  return { data: out, added, updated }
}

export interface PersonalExport {
  app: 'tvdash'
  kind: 'personal'
  version: 1
  exportedAt: string
  entries: PersonalData
}

export function exportPersonal(data: PersonalData, now: Date): PersonalExport {
  return {
    app: 'tvdash',
    kind: 'personal',
    version: 1,
    exportedAt: now.toISOString(),
    entries: { ...data },
  }
}

// The stored backup record, field by field: a missing / bad field reads as unset
export function parseBackupRecord(raw: unknown): BackupRecord {
  const r =
    raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {}
  const time = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : null)
  return {
    lastExportAt: time(r.lastExportAt),
    remindedAt: time(r.remindedAt),
    persistAsked: r.persistAsked === true,
  }
}

export interface BackupStatus {
  lastExportAt: number | null
  // Shows edited after the last export (every show when never exported); deletions aren't counted
  changedSince: number
  // No backup or an old one, enough changes, and not yet reminded since the last export
  reminderDue: boolean
}

// From `updatedAt`, not a counter: no extra write per edit, the same in every tab, and an import
// counts only entries newer than the export
export function backupStatus(
  entries: PersonalData,
  record: BackupRecord,
  now: number
): BackupStatus {
  const { lastExportAt, remindedAt } = record
  let changedSince = 0
  for (const e of Object.values(entries)) {
    if (lastExportAt == null || e.updatedAt > lastExportAt) changedSince++
  }
  const old = lastExportAt == null || now - lastExportAt > BACKUP_REMIND_DAYS * DAY_MS
  const remindedThisPeriod =
    remindedAt != null && (lastExportAt == null || remindedAt > lastExportAt)
  return {
    lastExportAt,
    changedSince,
    reminderDue: old && changedSince >= BACKUP_REMIND_CHANGES && !remindedThisPeriod,
  }
}

// "Last backup 40 days ago · 23 shows changed since" / "Last backup today" / "No backup yet" (the
// Data panel and the reminder notice)
export function backupLabel(status: BackupStatus, now: number): string {
  if (status.lastExportAt == null) return 'No backup yet'
  const when = `Last backup ${formatRelativeDays(status.lastExportAt, now)}`
  return status.changedSince > 0
    ? `${when} · ${countLabel(status.changedSince, ['show changed since', 'shows changed since'])}`
    : when
}

// The time an imported export file counts as the last backup, or null when it doesn't: no (or a
// future) export time, not newer than the recorded backup, or a stored entry from before that time
// which the file doesn't hold at least as new (a file from another browser) — that entry would
// read as backed up. Entries edited after the export time count as changed either way.
export function importedBackupTime(
  current: PersonalData,
  incoming: PersonalData,
  exportedAt: number | null,
  record: BackupRecord,
  now: number
): number | null {
  if (exportedAt == null || exportedAt > now) return null
  if (record.lastExportAt != null && exportedAt <= record.lastExportAt) return null
  for (const [key, mine] of Object.entries(current)) {
    if (mine.updatedAt > exportedAt) continue
    const theirs = lookup(incoming, key)
    if (!theirs || theirs.updatedAt < mine.updatedAt) return null
  }
  return exportedAt
}

// An export file's text → its entries and export time (null: missing / unreadable), or an error
// message (wrong file / version / not JSON)
export function parsePersonalExport(
  text: string
): { ok: true; data: PersonalData; exportedAt: number | null } | { ok: false; reason: string } {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    return { ok: false, reason: 'it is not a JSON file' }
  }
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  if (r.app !== 'tvdash' || r.kind !== 'personal')
    return { ok: false, reason: 'it is not a TV Dashboard notes export' }
  if (r.version !== 1) return { ok: false, reason: 'it was made by a newer version' }
  const at = typeof r.exportedAt === 'string' ? Date.parse(r.exportedAt) : NaN
  return {
    ok: true,
    data: parsePersonal(r.entries),
    exportedAt: Number.isFinite(at) && at > 0 ? at : null,
  }
}

export const isFavorite = (data: PersonalData, s: TvSeries) =>
  personalEntry(data, s.tvId)?.favorite === true
export const isDropped = (data: PersonalData, s: TvSeries) =>
  personalEntry(data, s.tvId)?.dropped === true
export const hasMyRating = (data: PersonalData, s: TvSeries) =>
  personalEntry(data, s.tvId)?.myRating != null

// The Shows "Mine" filter
export function matchesMine(data: PersonalData, s: TvSeries, mine: MineFilter): boolean {
  switch (mine) {
    case 'favorites':
      return isFavorite(data, s)
    case 'rated':
      return hasMyRating(data, s)
    case 'dropped':
      return isDropped(data, s)
    case 'notDropped':
      return !isDropped(data, s)
  }
}

// Keyed by MineFilter, so a value added to the type and left out here fails to compile
const MINE_FILTERS = Object.keys({
  favorites: true,
  rated: true,
  dropped: true,
  notDropped: true,
} satisfies Record<MineFilter, true>)
export const isMineFilter = (v: unknown): v is MineFilter => MINE_FILTERS.some((m) => m === v)

// ── Marks vs notes (v0.4.74) ─────────────────────────────────────────────────────────────────
// Favorites / ratings / dropped stay in localStorage (sync, first paint); notes live in IndexedDB
// (notesStore.ts). These keep the two halves apart and put them back together for consumers.

export interface StoredNote {
  text: string
  updatedAt: number
}
export type NotesById = Record<string, StoredNote>

const emptyNotes = (): NotesById => Object.create(null) as NotesById

// Entries → marks only (notes removed; entries left with nothing dropped) + the notes they carried
export function splitNotes(data: PersonalData): { marks: PersonalData; notes: NotesById } {
  const marks = empty()
  const notes = emptyNotes()
  for (const [key, entry] of Object.entries(data)) {
    const { notes: text, ...rest } = entry
    if (text != null) notes[key] = { text, updatedAt: entry.updatedAt }
    if (hasContent(rest)) marks[key] = rest
  }
  return { marks, notes }
}

// One show's marks + note → its entry (updatedAt = the newer of the two)
function joinEntry(m: PersonalEntry | undefined, note: StoredNote): PersonalEntry {
  return { ...m, notes: note.text, updatedAt: Math.max(m?.updatedAt ?? 0, note.updatedAt) }
}

// Marks + notes → the entries consumers see
export function combineNotes(marks: PersonalData, notes: NotesById): PersonalData {
  const out = Object.assign(empty(), marks)
  for (const [key, note] of Object.entries(notes)) out[key] = joinEntry(lookup(marks, key), note)
  return out
}

// The combined entry of one show, without combining everything
export function combinedEntry(
  marks: PersonalData,
  notes: NotesById,
  tvId: TvId
): PersonalEntry | undefined {
  const key = String(tvId)
  const m = lookup(marks, key)
  const note = lookup(notes, key)
  return note ? joinEntry(m, note) : m
}

// A copy of `notes` with one show's note replaced (null = removed)
export function withNote(notes: NotesById, tvId: TvId, note: StoredNote | null): NotesById {
  const out = Object.assign(emptyNotes(), notes)
  if (note) out[String(tvId)] = note
  else delete out[String(tvId)]
  return out
}

// Per show, the more recently edited note wins (a missing one always loses); sources apply in
// order. `changed` = the keys whose note differs from `base` (each once).
export function mergeNotes(
  base: NotesById,
  ...sources: NotesById[]
): { notes: NotesById; changed: string[] } {
  const notes = Object.assign(emptyNotes(), base)
  const changed = new Set<string>()
  for (const incoming of sources) {
    for (const [key, note] of Object.entries(incoming)) {
      const mine = lookup(notes, key)
      if (!mine || note.updatedAt > mine.updatedAt) {
        notes[key] = note
        changed.add(key)
      }
    }
  }
  return { notes, changed: [...changed] }
}

// The pending-notes key (written on pagehide): notes, plus deletions recorded as empty-text
// entries (tvId → when it was deleted)
export interface PendingNotes {
  notes: NotesById
  deletions: Map<string, number> // runtime only (never persisted as is): a Map
}

export function parsePendingNotes(raw: unknown): PendingNotes {
  const deletions = new Map<string, number>()
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    for (const [key, v] of Object.entries(raw)) {
      if (parseTvId(key) == null || !v || typeof v !== 'object') continue
      const n = v as Record<string, unknown>
      if (n.text === '' && typeof n.updatedAt === 'number' && Number.isFinite(n.updatedAt))
        deletions.set(key, n.updatedAt)
    }
  }
  return { notes: parseNotesById(raw), deletions }
}

// Notes at load: IndexedDB's, then old-format (localStorage) and pending ones (newer wins), pending
// deletions (when newer than the note), then notes typed since mount. `changed` = keys to write back.
export function mergeLoadedNotes(
  stored: NotesById,
  legacy: NotesById,
  pending: PendingNotes,
  typed: NotesById
): { notes: NotesById; changed: string[] } {
  const { notes, changed } = mergeNotes(stored, legacy, pending.notes)
  const all = new Set(changed)
  for (const [key, at] of pending.deletions) {
    const n = lookup(notes, key)
    if (n && at >= n.updatedAt) {
      delete notes[key]
      all.add(key)
    }
  }
  const final = mergeNotes(notes, typed)
  for (const key of final.changed) all.add(key)
  return { notes: final.notes, changed: [...all] }
}

// Untrusted { [tvId]: { text, updatedAt } } (the pending-notes key) → notes; bad entries dropped
export function parseNotesById(raw: unknown): NotesById {
  const out = emptyNotes()
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out
  for (const [key, v] of Object.entries(raw)) {
    if (parseTvId(key) == null || !v || typeof v !== 'object') continue
    const n = v as Record<string, unknown>
    if (
      typeof n.text === 'string' &&
      n.text.trim() !== '' &&
      typeof n.updatedAt === 'number' &&
      Number.isFinite(n.updatedAt)
    ) {
      out[key] = { text: n.text.slice(0, PERSONAL_NOTES_MAX), updatedAt: n.updatedAt }
    }
  }
  return out
}
