import { describe, it, expect } from 'vitest'
import { NAV_PAGES, PAGES } from './pages'
import { PAGE_LOADERS } from './pageLoaders'

describe('PAGES', () => {
  it('has unique page keys and paths', () => {
    const keys = PAGES.map((p) => p.page)
    const paths = PAGES.map((p) => p.path)
    expect(new Set(keys).size).toBe(keys.length)
    expect(new Set(paths).size).toBe(paths.length)
  })

  it('has absolute paths', () => {
    for (const p of PAGES) expect(p.path.startsWith('/')).toBe(true)
  })

  it('lists nav pages in sidebar order', () => {
    expect(NAV_PAGES.map((p) => p.path)).toEqual(['/', '/shows', '/stats'])
  })

  it('keeps Show Detail out of the nav', () => {
    const detail = PAGES.find((p) => p.path === '/shows/:id')
    expect(detail).toBeDefined()
    expect(detail && 'nav' in detail).toBe(false)
  })

  it('derives PAGE_LOADERS from exactly the table keys', () => {
    expect(Object.keys(PAGE_LOADERS).sort()).toEqual(PAGES.map((p) => p.page).sort())
  })
})

describe('PAGES relations', () => {
  it('every non-nav row has a parent or a title', () => {
    for (const p of PAGES) {
      if ('nav' in p) continue
      expect('parent' in p || 'title' in p).toBe(true)
    }
  })

  it('a parent is a nav page', () => {
    for (const p of PAGES) {
      if (!('parent' in p)) continue
      const parent = PAGES.find((r) => r.page === p.parent)
      expect(parent && 'nav' in parent).toBe(true)
    }
  })
})

describe('PAGES aliases', () => {
  const aliases = PAGES.flatMap((p) => ('aliases' in p ? [...p.aliases] : []))

  it('are absolute, lowercase, without params or a trailing slash', () => {
    for (const a of aliases) expect(a).toMatch(/^\/[a-z0-9-]+(\/[a-z0-9-]+)*$/)
  })

  it('shadow no page path and no other alias', () => {
    const all = [...PAGES.map((p) => p.path), ...aliases]
    expect(new Set(all).size).toBe(all.length)
  })

  it('/statistics leads to Statistics', () => {
    const stats = PAGES.find((p) => p.page === 'statistics')
    expect(stats && 'aliases' in stats && stats.aliases).toContain('/statistics')
  })
})
