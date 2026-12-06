import { describe, it, expect } from 'vitest'
import { NAV_SHORTCUTS, PAGE_SHORTCUTS, SHORTCUTS } from './shortcuts'
import { NAV_PAGES } from '../routes/pages'

const allKeys = () => [
  ...SHORTCUTS.map((s) => s.keys),
  ...NAV_SHORTCUTS.map((s) => s.keys),
  ...Object.values(PAGE_SHORTCUTS).flatMap((g) => g.items.map((i) => i.keys)),
]

describe('shortcuts', () => {
  it('no two shortcuts (global, go-to, page) share a key sequence', () => {
    const keys = allKeys()
    expect(new Set(keys).size).toBe(keys.length)
  })

  it('every go-to key is g then one printable character', () => {
    for (const { keys } of NAV_SHORTCUTS) expect(keys).toMatch(/^g \S$/)
  })

  it('one go-to shortcut per nav page, in nav order, labelled from the table', () => {
    expect(NAV_SHORTCUTS.map((s) => s.to)).toEqual(NAV_PAGES.map((p) => p.path))
    expect(NAV_SHORTCUTS.map((s) => s.label)).toEqual([
      'Go to Dashboard',
      'Go to Shows',
      'Go to Statistics',
    ])
  })

  it('a go-to key is no prefix clash with a single-key global (g is free)', () => {
    expect(SHORTCUTS.map((s) => s.keys)).not.toContain('g')
  })
})
