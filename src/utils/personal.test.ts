import { describe, it, expect } from 'vitest'
import {
  applyPatch,
  combinedEntry,
  exportPersonal,
  importedBackupTime,
  isMineFilter,
  matchesMine,
  mergeLoadedNotes,
  mergeNotes,
  mergePersonal,
  parsePendingNotes,
  parsePersonal,
  parsePersonalExport,
  personalEntry,
  withEntry,
  withNote,
  type NotesById,
  backupStatus,
  parseBackupRecord,
} from './personal'
import { BACKUP_REMIND_CHANGES, BACKUP_REMIND_DAYS } from '../constants/backup'
import { favoriteEntries } from '../context/personal.fixture'
import { DAY_MS } from './format'
import { makeSeries, tvId } from './series.fixture'
import { PERSONAL_NOTES_MAX } from '../types/personal'

describe('parsePersonal', () => {
  it('non-objects → empty', () => {
    for (const raw of [null, undefined, 'x', 3, [], true])
      expect(Object.keys(parsePersonal(raw))).toEqual([])
  })

  it('keeps only canonical TV ID keys', () => {
    const data = parsePersonal({
      '1': { favorite: true, updatedAt: 1 },
      '01': { favorite: true, updatedAt: 1 },
      constructor: { favorite: true, updatedAt: 1 },
      toString: { favorite: true, updatedAt: 1 },
      abc: { favorite: true, updatedAt: 1 },
    })
    expect(Object.keys(data)).toEqual(['1'])
    expect(personalEntry(data, tvId(1))?.favorite).toBe(true)
    // Inherited members are not entries
    expect(parsePersonal(JSON.parse('{"__proto__": {"favorite": true, "updatedAt": 1}}'))).toEqual(
      {}
    )
  })

  it('validates each field; empty entries are dropped; notes truncated', () => {
    const data = parsePersonal({
      '1': { favorite: 'yes', myRating: 11, dropped: 1, notes: '  ', updatedAt: 5 },
      '2': { myRating: 7.5, notes: 'x'.repeat(PERSONAL_NOTES_MAX + 10), updatedAt: 'later' },
      '3': { myRating: 8, dropped: true, updatedAt: 9 },
    })
    expect(personalEntry(data, tvId(1))).toBeUndefined()
    expect(personalEntry(data, tvId(2))).toEqual({
      notes: 'x'.repeat(PERSONAL_NOTES_MAX),
      updatedAt: 0,
    })
    expect(personalEntry(data, tvId(3))).toEqual({ myRating: 8, dropped: true, updatedAt: 9 })
  })
})

describe('applyPatch', () => {
  it('sets and clears fields, stamping updatedAt', () => {
    const a = applyPatch(undefined, { favorite: true, myRating: 8 }, 10)
    expect(a).toEqual({ favorite: true, myRating: 8, updatedAt: 10 })
    const b = applyPatch(a!, { myRating: null, notes: 'hi' }, 11)
    expect(b).toEqual({ favorite: true, notes: 'hi', updatedAt: 11 })
  })

  it('nothing left → null; invalid rating clears it', () => {
    expect(applyPatch({ favorite: true, updatedAt: 1 }, { favorite: false }, 2)).toBeNull()
    expect(applyPatch({ myRating: 5, dropped: true, updatedAt: 1 }, { myRating: 12 }, 2)).toEqual({
      dropped: true,
      updatedAt: 2,
    })
  })

  it('blank notes clear them; long notes are truncated', () => {
    expect(applyPatch({ notes: 'x', favorite: true, updatedAt: 1 }, { notes: '   ' }, 2)).toEqual({
      favorite: true,
      updatedAt: 2,
    })
    expect(
      applyPatch(undefined, { notes: 'y'.repeat(PERSONAL_NOTES_MAX + 1) }, 2)?.notes
    ).toHaveLength(PERSONAL_NOTES_MAX)
  })
})

describe('withEntry / mergePersonal', () => {
  it('withEntry replaces or removes one show without touching the input', () => {
    const data = parsePersonal({ '1': { favorite: true, updatedAt: 1 } })
    const added = withEntry(data, tvId(2), { dropped: true, updatedAt: 2 })
    expect(Object.keys(added).sort()).toEqual(['1', '2'])
    expect(Object.keys(withEntry(added, tvId(1), null))).toEqual(['2'])
    expect(Object.keys(data)).toEqual(['1'])
  })

  it('the newer edit wins per show and counts added / updated', () => {
    const mine = parsePersonal({
      '1': { notes: 'newer', updatedAt: 20 },
      '2': { notes: 'old', updatedAt: 5 },
    })
    const incoming = parsePersonal({
      '1': { notes: 'older', updatedAt: 10 },
      '2': { notes: 'new', updatedAt: 9 },
      '3': { favorite: true, updatedAt: 1 },
    })
    const { data, added, updated } = mergePersonal(mine, incoming)
    expect(personalEntry(data, tvId(1))?.notes).toBe('newer')
    expect(personalEntry(data, tvId(2))?.notes).toBe('new')
    expect(personalEntry(data, tvId(3))?.favorite).toBe(true)
    expect({ added, updated }).toEqual({ added: 1, updated: 1 })
  })
})

describe('export / import', () => {
  it('round-trips through JSON', () => {
    const data = parsePersonal({
      '7': { favorite: true, myRating: 9, notes: 'a "quote"', updatedAt: 3 },
    })
    const text = JSON.stringify(exportPersonal(data, new Date('2026-12-01T00:00:00Z')))
    const back = parsePersonalExport(text)
    expect(back.ok && personalEntry(back.data, tvId(7))).toEqual({
      favorite: true,
      myRating: 9,
      notes: 'a "quote"',
      updatedAt: 3,
    })
  })

  it('rejects other files with a reason', () => {
    expect(parsePersonalExport('nope')).toEqual({ ok: false, reason: 'it is not a JSON file' })
    expect(parsePersonalExport('{"app":"other"}')).toMatchObject({
      ok: false,
      reason: expect.stringContaining('not a TV Dashboard'),
    })
    expect(parsePersonalExport('{"app":"tvdash","kind":"personal","version":2}')).toMatchObject({
      ok: false,
      reason: expect.stringContaining('newer'),
    })
  })
})

describe('matchesMine', () => {
  const data = parsePersonal({
    '1': { favorite: true, updatedAt: 1 },
    '2': { myRating: 6, dropped: true, updatedAt: 1 },
  })
  const a = makeSeries({ tvId: 1 })
  const b = makeSeries({ tvId: 2 })
  const c = makeSeries({ tvId: 3 })

  it('favorites / rated / dropped', () => {
    expect([a, b, c].filter((s) => matchesMine(data, s, 'favorites'))).toEqual([a])
    expect([a, b, c].filter((s) => matchesMine(data, s, 'rated'))).toEqual([b])
    expect([a, b, c].filter((s) => matchesMine(data, s, 'dropped'))).toEqual([b])
  })

  it('notDropped keeps shows with no entry and leaves out dropped ones', () => {
    expect([a, b, c].filter((s) => matchesMine(data, s, 'notDropped'))).toEqual([a, c])
  })

  it('isMineFilter rejects anything else', () => {
    expect(isMineFilter('favorites')).toBe(true)
    expect(isMineFilter('notDropped')).toBe(true)
    expect(isMineFilter('constructor')).toBe(false)
    expect(isMineFilter(null)).toBe(false)
  })
})

describe('notes helpers', () => {
  const notes = (o: Record<string, [string, number]>): NotesById =>
    Object.assign(
      Object.create(null) as NotesById,
      Object.fromEntries(
        Object.entries(o).map(([k, [text, updatedAt]]) => [k, { text, updatedAt }])
      )
    )

  it('withNote replaces or removes one note without touching the input', () => {
    const base = notes({ '1': ['a', 1] })
    expect(withNote(base, tvId(2), { text: 'b', updatedAt: 2 })).toEqual({
      '1': { text: 'a', updatedAt: 1 },
      '2': { text: 'b', updatedAt: 2 },
    })
    expect(withNote(base, tvId(1), null)).toEqual({})
    expect(base).toEqual({ '1': { text: 'a', updatedAt: 1 } })
  })

  it('combinedEntry joins the marks and note of one show', () => {
    const marks = parsePersonal({ '1': { favorite: true, updatedAt: 5 } })
    expect(combinedEntry(marks, notes({ '1': ['n', 9] }), tvId(1))).toEqual({
      favorite: true,
      notes: 'n',
      updatedAt: 9,
    })
    expect(combinedEntry(marks, notes({}), tvId(1))).toEqual({ favorite: true, updatedAt: 5 })
    expect(combinedEntry(marks, notes({ '2': ['only', 3] }), tvId(2))).toEqual({
      notes: 'only',
      updatedAt: 3,
    })
    expect(combinedEntry(marks, notes({}), tvId(3))).toBeUndefined()
  })

  it('mergeNotes applies several sources in order; each changed key once', () => {
    const r = mergeNotes(
      notes({ '1': ['old', 1] }),
      notes({ '1': ['mid', 2] }),
      notes({ '1': ['new', 3], '2': ['x', 1] })
    )
    expect(r.notes['1']!.text).toBe('new')
    expect(r.changed.sort()).toEqual(['1', '2'])
    expect(mergeNotes(notes({ '1': ['keep', 5] }), notes({ '1': ['older', 4] })).changed).toEqual(
      []
    )
  })

  it('parsePendingNotes splits notes from deletions (empty text); bad keys / values dropped', () => {
    const p = parsePendingNotes({
      '1': { text: 'hi', updatedAt: 2 },
      '2': { text: '', updatedAt: 3 },
      '01': { text: '', updatedAt: 1 },
      constructor: { text: '', updatedAt: 1 },
      '4': { text: '' },
    })
    expect(p.notes).toEqual({ '1': { text: 'hi', updatedAt: 2 } })
    expect(p.deletions).toEqual(new Map([['2', 3]]))
    expect(parsePendingNotes('garbage')).toEqual({ notes: {}, deletions: new Map() })
  })

  it('parsePendingNotes: deletions are a Map; prototype-like keys (own keys from JSON) are dropped', () => {
    const raw = JSON.parse(
      '{"__proto__": {"text": "", "updatedAt": 1}, "toString": {"text": "", "updatedAt": 1}, "7": {"text": "", "updatedAt": 5}}'
    )
    const { deletions } = parsePendingNotes(raw)
    expect(deletions).toBeInstanceOf(Map)
    expect([...deletions]).toEqual([['7', 5]])
  })

  it('mergeLoadedNotes: stored ← old-format ← pending, newer deletions, then typed notes win', () => {
    const stored = notes({ '1': ['stored', 1], '2': ['gone', 1], '3': ['kept', 5] })
    const legacy = notes({ '4': ['legacy', 1] })
    const pending = {
      notes: notes({ '1': ['pending', 2] }),
      deletions: new Map([
        ['2', 2],
        ['3', 4],
      ]),
    }
    const typed = notes({ '5': ['typed', 9] })
    const r = mergeLoadedNotes(stored, legacy, pending, typed)
    expect(Object.fromEntries(Object.entries(r.notes).map(([k, n]) => [k, n.text]))).toEqual({
      '1': 'pending',
      '3': 'kept',
      '4': 'legacy',
      '5': 'typed',
    })
    expect(r.changed.sort()).toEqual(['1', '2', '4', '5'])
  })
})

describe('parseBackupRecord', () => {
  it('reads valid fields; anything else is unset', () => {
    expect(parseBackupRecord({ lastExportAt: 5, remindedAt: 7, persistAsked: true })).toEqual({
      lastExportAt: 5,
      remindedAt: 7,
      persistAsked: true,
    })
    const unset = { lastExportAt: null, remindedAt: null, persistAsked: false }
    expect(parseBackupRecord(undefined)).toEqual(unset)
    expect(parseBackupRecord([])).toEqual(unset)
    expect(parseBackupRecord({ lastExportAt: '5', remindedAt: -1, persistAsked: 'yes' })).toEqual(
      unset
    )
    expect(parseBackupRecord({ lastExportAt: Infinity })).toEqual(unset)
  })
})

describe('backupStatus', () => {
  const DAY = DAY_MS
  const NOW = 1_800_000_000_000
  const entries = (n: number, updatedAt: number) => parsePersonal(favoriteEntries(n, updatedAt))
  const record = (o: Partial<ReturnType<typeof parseBackupRecord>> = {}) => ({
    ...parseBackupRecord({}),
    ...o,
  })

  it('never exported: every show counts as changed', () => {
    const s = backupStatus(entries(3, NOW - DAY), record(), NOW)
    expect(s).toEqual({ lastExportAt: null, changedSince: 3, reminderDue: false })
  })

  it('changed since = edited after the last export', () => {
    const data = parsePersonal({
      '1': { favorite: true, updatedAt: NOW - 5 * DAY },
      '2': { favorite: true, updatedAt: NOW - DAY },
      '3': { favorite: true, updatedAt: NOW - DAY },
    })
    expect(backupStatus(data, record({ lastExportAt: NOW - 2 * DAY }), NOW).changedSince).toBe(2)
  })

  it('reminder due: old (or no) backup and enough changes', () => {
    const old = NOW - (BACKUP_REMIND_DAYS + 10) * DAY
    const many = entries(BACKUP_REMIND_CHANGES + 2, NOW - DAY)
    expect(backupStatus(many, record({ lastExportAt: old }), NOW).reminderDue).toBe(true)
    expect(backupStatus(many, record(), NOW).reminderDue).toBe(true)
    // Too few changes
    expect(
      backupStatus(
        entries(BACKUP_REMIND_CHANGES - 1, NOW - DAY),
        record({ lastExportAt: old }),
        NOW
      ).reminderDue
    ).toBe(false)
    // Recent backup, whatever the changes
    expect(
      backupStatus(entries(50, NOW - DAY), record({ lastExportAt: NOW - 10 * DAY }), NOW)
        .reminderDue
    ).toBe(false)
  })

  it('reminded since the last export: not again until the next export', () => {
    const old = NOW - 40 * DAY
    const many = entries(12, NOW - DAY)
    expect(
      backupStatus(many, record({ lastExportAt: old, remindedAt: NOW - DAY }), NOW).reminderDue
    ).toBe(false)
    expect(backupStatus(many, record({ remindedAt: NOW - DAY }), NOW).reminderDue).toBe(false)
    // Reminded before the last export: a new period
    expect(
      backupStatus(many, record({ lastExportAt: old, remindedAt: old - DAY }), NOW).reminderDue
    ).toBe(true)
  })

  // An imported export file is the user's backup when it covers what is stored
  describe('importedBackupTime', () => {
    const AT = NOW - 3 * DAY
    const file = entries(3, AT - DAY)

    it('a restore in a fresh browser: the file time; then nothing counts as changed', () => {
      expect(importedBackupTime(parsePersonal({}), file, AT, record(), NOW)).toBe(AT)
      expect(backupStatus(file, record({ lastExportAt: AT }), NOW).changedSince).toBe(0)
    })

    it('entries edited after the export time do not prevent it (they count as changed)', () => {
      const mine = parsePersonal({ '99': { favorite: true, updatedAt: NOW - DAY } })
      expect(importedBackupTime(mine, file, AT, record(), NOW)).toBe(AT)
    })

    it('no / a future export time, or not newer than the recorded backup → null', () => {
      expect(importedBackupTime(file, file, null, record(), NOW)).toBeNull()
      expect(importedBackupTime(file, file, NOW + DAY, record(), NOW)).toBeNull()
      expect(importedBackupTime(file, file, AT, record({ lastExportAt: AT }), NOW)).toBeNull()
      expect(importedBackupTime(file, file, AT, record({ lastExportAt: AT - DAY }), NOW)).toBe(AT)
    })

    it('an older stored entry the file lacks, or holds an older edit of → null', () => {
      const extra = parsePersonal({ '99': { favorite: true, updatedAt: AT - DAY } })
      expect(importedBackupTime(extra, file, AT, record(), NOW)).toBeNull()
      expect(importedBackupTime(file, entries(3, AT - 2 * DAY), AT, record(), NOW)).toBeNull()
    })

    it('parsePersonalExport reads the export time; missing / unreadable → null', () => {
      const text = JSON.stringify(exportPersonal(file, new Date(AT)))
      expect(parsePersonalExport(text)).toMatchObject({ ok: true, exportedAt: AT })
      const bare = { app: 'tvdash', kind: 'personal', version: 1, entries: {} }
      expect(parsePersonalExport(JSON.stringify(bare))).toMatchObject({ exportedAt: null })
      expect(parsePersonalExport(JSON.stringify({ ...bare, exportedAt: 'soon' }))).toMatchObject({
        exportedAt: null,
      })
    })
  })
})
