import { describe, it, expect } from 'vitest'
import {
  PRESET_LIMIT,
  addPreset,
  parsePresets,
  presetSummary,
  removePreset,
  type FilterPreset,
} from './filterPresets'
import { DEFAULT_FILTERS } from './showFilters'
import type { Filters } from '../types/filters'

const crime: Filters = { ...DEFAULT_FILTERS, genres: ['Crime'], progress: 'notStarted' }
const p = (name: string, filters: Filters = crime): FilterPreset => ({ name, filters })

describe('parsePresets', () => {
  it('non-array → []', () => {
    for (const raw of [undefined, null, 'x', 42, {}, { 0: p('a') }])
      expect(parsePresets(raw)).toEqual([])
  })

  it('round trip of valid entries', () => {
    expect(parsePresets([p('Crime to start')])).toEqual([p('Crime to start')])
  })

  it('drops bad entries; trims names; rejects blank / too long', () => {
    const list = parsePresets([
      null,
      'x',
      { filters: crime },
      { name: '  ', filters: crime },
      { name: 'x'.repeat(41), filters: crime },
      { name: '  Ok  ', filters: crime },
    ])
    expect(list.map((e) => e.name)).toEqual(['Ok'])
  })

  it('same name → first wins; at most 12', () => {
    expect(parsePresets([p('A'), p('A', DEFAULT_FILTERS)])).toEqual([p('A')])
    expect(parsePresets(Array.from({ length: 20 }, (_, i) => p(`V${i}`)))).toHaveLength(
      PRESET_LIMIT
    )
  })

  it('corrupt / old filters fall back per field', () => {
    const [e] = parsePresets([
      { name: 'Old', filters: { genres: ['Drama'], sortBy: 'nope', rating: 'x' } },
    ])
    expect(e!.filters.genres).toEqual(['Drama'])
    expect(e!.filters.sortBy).toBe(DEFAULT_FILTERS.sortBy)
    expect(e!.filters.rating).toBeNull()
    expect(parsePresets([{ name: 'No filters' }])[0]!.filters).toEqual(DEFAULT_FILTERS)
  })

  it('inherited-key names are plain names', () => {
    expect(parsePresets([p('constructor'), p('__proto__')]).map((e) => e.name)).toEqual([
      'constructor',
      '__proto__',
    ])
  })
})

describe('addPreset / removePreset', () => {
  it('adds, replaces by name in place, refuses a 13th new name and invalid names', () => {
    const one = addPreset([], p('A'))!
    expect(one).toEqual([p('A')])
    const replaced = addPreset([p('A'), p('B')], p('A', DEFAULT_FILTERS))!
    expect(replaced).toEqual([p('A', DEFAULT_FILTERS), p('B')])
    const full = Array.from({ length: PRESET_LIMIT }, (_, i) => p(`V${i}`))
    expect(addPreset(full, p('New'))).toBeNull()
    expect(addPreset(full, p('V3', DEFAULT_FILTERS))).not.toBeNull()
    expect(addPreset([], p('   '))).toBeNull()
  })

  it('removes by name only', () => {
    expect(removePreset([p('A'), p('B')], 'A')).toEqual([p('B')])
    expect(removePreset([p('A')], 'Z')).toEqual([p('A')])
  })
})

describe('presetSummary', () => {
  it('active filters in words, cut to 40', () => {
    expect(presetSummary(crime)).toBe('Crime, Not started')
    expect(presetSummary(DEFAULT_FILTERS)).toBe('My view')
    const long = presetSummary({
      ...DEFAULT_FILTERS,
      genres: ['Science Fiction', 'Documentary', 'Animation', 'Comedy'],
    })
    expect(long.length).toBeLessThanOrEqual(40)
    expect(long.endsWith('…')).toBe(true)
  })
})
