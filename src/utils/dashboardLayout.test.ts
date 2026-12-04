import { describe, expect, it } from 'vitest'
import { DASHBOARD_SECTIONS, DEFAULT_LAYOUT, type SectionId } from '../pages/dashboard/sections'
import { columnEntries, moveSection, parseDashboardLayout, setVisible } from './dashboardLayout'

const ids = (layout: readonly { id: SectionId }[]) => layout.map((e) => e.id)
const defaultIds = DASHBOARD_SECTIONS.map((s) => s.id)
const hiddenOf = (layout: readonly { id: SectionId; visible: boolean }[]) =>
  layout.filter((e) => !e.visible).map((e) => e.id)

describe('parseDashboardLayout', () => {
  it.each([undefined, null, {}, 'stats', 42, { 0: { id: 'stats', visible: false } }])(
    '%j → default',
    (raw) => {
      expect(parseDashboardLayout(raw)).toBe(DEFAULT_LAYOUT)
    }
  )

  it('a valid saved layout round-trips', () => {
    const saved = [...DEFAULT_LAYOUT].reverse().map((e, i) => ({ ...e, visible: i % 2 === 0 }))
    expect(parseDashboardLayout(saved)).toEqual(saved)
  })

  it('drops unknown ids and non-object entries', () => {
    const out = parseDashboardLayout([
      { id: 'nope', visible: false },
      null,
      'stats',
      3,
      { visible: false },
      { id: 'recent', visible: false },
    ])
    expect(ids(out)).toEqual(expect.arrayContaining(defaultIds))
    expect(out).toHaveLength(defaultIds.length)
    expect(hiddenOf(out)).toEqual(['recent'])
  })

  it('inherited-key ids are not sections', () => {
    const out = parseDashboardLayout([
      { id: 'constructor', visible: false },
      { id: 'toString', visible: false },
      { id: '__proto__', visible: false },
    ])
    expect(out).toEqual(DEFAULT_LAYOUT)
  })

  it('a repeated id is kept once — first wins', () => {
    const out = parseDashboardLayout([
      { id: 'explore', visible: false },
      { id: 'explore', visible: true },
    ])
    expect(out.filter((e) => e.id === 'explore')).toEqual([{ id: 'explore', visible: false }])
    expect(out).toHaveLength(defaultIds.length)
  })

  it('non-boolean visible → visible', () => {
    const out = parseDashboardLayout(
      DEFAULT_LAYOUT.map((e) => ({ id: e.id, visible: e.id === 'stats' ? 'no' : false }))
    )
    expect(out.find((e) => e.id === 'stats')?.visible).toBe(true)
    expect(hiddenOf(out)).toHaveLength(defaultIds.length - 1)
  })

  it('a section missing from the saved list is inserted visible at its default position, other choices kept', () => {
    // Saved before Insights existed, with Not Started moved above the tabs and Recently Watched hidden
    const saved = DEFAULT_LAYOUT.filter((e) => e.id !== 'insights').map((e) =>
      e.id === 'recent' ? { ...e, visible: false } : e
    )
    const moved = moveSection(saved, 'notStarted', 'up')
    const out = parseDashboardLayout(moved)
    expect(ids(columnEntries(out, 'side'))).toEqual(['insights', 'notStarted', 'tabs'])
    expect(out.find((e) => e.id === 'insights')?.visible).toBe(true)
    expect(hiddenOf(out)).toEqual(['recent'])
  })

  it('a missing first section goes first; an empty array → every section, default order', () => {
    expect(ids(parseDashboardLayout(DEFAULT_LAYOUT.slice(1)))).toEqual(defaultIds)
    expect(parseDashboardLayout([])).toEqual(DEFAULT_LAYOUT)
  })
})

describe('moveSection', () => {
  it('swaps with the neighbour in the same column', () => {
    const out = moveSection(DEFAULT_LAYOUT, 'recent', 'up')
    expect(ids(columnEntries(out, 'main'))).toEqual([
      'highlights',
      'recent',
      'continue',
      'favorites',
    ])
  })

  it('skips sections of other columns', () => {
    // Insights is first in side; the previous entries (main) are skipped → no-op at the column's start
    expect(moveSection(DEFAULT_LAYOUT, 'insights', 'up')).toBe(DEFAULT_LAYOUT)
    // Interleave the columns: main / side alternate in the array, the move still stays in side
    const mixed = parseDashboardLayout(
      [
        'stats',
        'picker',
        'milestones',
        'highlights',
        'insights',
        'continue',
        'tabs',
        'recent',
        'notStarted',
        'explore',
      ].map((id) => ({ id, visible: true }))
    )
    const out = moveSection(mixed, 'notStarted', 'up')
    expect(ids(columnEntries(out, 'side'))).toEqual(['insights', 'notStarted', 'tabs'])
    // Favorites (missing from this list) is inserted after Recently Watched by the repair
    expect(ids(columnEntries(out, 'main'))).toEqual([
      'highlights',
      'continue',
      'recent',
      'favorites',
    ])
  })

  it('ends of a column are a no-op (same layout)', () => {
    expect(moveSection(DEFAULT_LAYOUT, 'highlights', 'up')).toBe(DEFAULT_LAYOUT)
    expect(moveSection(DEFAULT_LAYOUT, 'favorites', 'down')).toBe(DEFAULT_LAYOUT)
    expect(moveSection(DEFAULT_LAYOUT, 'explore', 'down')).toBe(DEFAULT_LAYOUT)
  })

  it('hidden sections keep their slot and still count as neighbours', () => {
    const hidden = setVisible(DEFAULT_LAYOUT, 'continue', false)
    const out = moveSection(hidden, 'recent', 'up')
    expect(columnEntries(out, 'main')).toEqual([
      { id: 'highlights', visible: true },
      { id: 'recent', visible: true },
      { id: 'continue', visible: false },
      { id: 'favorites', visible: true },
    ])
  })

  it('never mutates its input', () => {
    const before = JSON.stringify(DEFAULT_LAYOUT)
    moveSection(DEFAULT_LAYOUT, 'recent', 'up')
    setVisible(DEFAULT_LAYOUT, 'recent', false)
    expect(JSON.stringify(DEFAULT_LAYOUT)).toBe(before)
  })
})

describe('setVisible', () => {
  it('changes one entry only', () => {
    const out = setVisible(DEFAULT_LAYOUT, 'milestones', false)
    expect(hiddenOf(out)).toEqual(['milestones'])
    expect(ids(out)).toEqual(defaultIds)
  })
})

describe('Favorites section in older saved layouts', () => {
  it('is inserted visible after Recently Watched, other choices kept', () => {
    // A layout saved before Favorites existed, with Recently Watched hidden
    const old = DASHBOARD_SECTIONS.filter((s) => s.id !== 'favorites').map((s) => ({
      id: s.id,
      visible: s.id !== 'recent',
    }))
    const parsed = parseDashboardLayout(old)
    expect(ids(parsed).indexOf('favorites')).toBe(ids(parsed).indexOf('recent') + 1)
    expect(parsed.find((e) => e.id === 'favorites')?.visible).toBe(true)
    expect(hiddenOf(parsed)).toEqual(['recent'])
  })
})
