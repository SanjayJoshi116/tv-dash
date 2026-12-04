import { describe, expect, it } from 'vitest'
import { DASHBOARD_SECTIONS, sectionLimit, type ListSectionId } from './sections'

describe('section limits', () => {
  const listIds = DASHBOARD_SECTIONS.flatMap((s) => ('limit' in s ? [s.id as ListSectionId] : []))

  it('every list section has a positive whole-number limit', () => {
    expect(listIds).toEqual(['continue', 'recent', 'favorites', 'tabs', 'notStarted'])
    for (const id of listIds) {
      expect(Number.isInteger(sectionLimit(id))).toBe(true)
      expect(sectionLimit(id)).toBeGreaterThan(0)
    }
  })

  it('keeps the shipped caps', () => {
    expect(listIds.map((id) => [id, sectionLimit(id)])).toEqual([
      ['continue', 6],
      ['recent', 3],
      ['favorites', 6],
      ['tabs', 6],
      ['notStarted', 8],
    ])
  })
})
