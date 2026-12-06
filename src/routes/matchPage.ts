import { matchPath, type Params } from 'react-router-dom'
import { PAGES, type NavPage, type PageKey, type PageRow } from './pages'

// Pathname → page-table row: the one place page relations (selected nav item, parent, title) are
// read from a URL. Table order, so an exact row (/shows) wins over a param row (/shows/:id).
// Matches like the router: case-insensitive, trailing slashes ignored, end-anchored
// (/shows/12/extra is no page).

export interface PageMatch {
  row: PageRow
  params: Params
}

export function matchPage(pathname: string): PageMatch | null {
  for (const row of PAGES) {
    const m = matchPath({ path: row.path, caseSensitive: false, end: true }, pathname)
    if (m) return { row, params: m.params }
  }
  return null
}

type RowOf<K extends PageKey> = Extract<PageRow, { page: K }>

const ROWS = Object.fromEntries(PAGES.map((r) => [r.page, r])) as { [K in PageKey]: RowOf<K> }

// A page's row / route pattern by key — never a path literal (`useMatch(pathOf('showDetail'))`)
export const rowOf = <K extends PageKey>(key: K): RowOf<K> => ROWS[key]
type PathOf = { [K in PageKey]: RowOf<K>['path'] }
const PATHS = Object.fromEntries(PAGES.map((r) => [r.page, r.path])) as PathOf
export const pathOf = <K extends PageKey>(key: K): PathOf[K] => PATHS[key]

const navPathOf = (key: NavPage['page']): NavPage['path'] => ROWS[key].path

// The nav item to select for a row: its own, else its parent's; null = a row with neither
export function navKeyFor(row: PageRow): NavPage['path'] | null {
  if ('nav' in row) return row.path
  if ('parent' in row) return navPathOf(row.parent)
  return null
}

// The canonical spelling of a page URL's path: the row's static segments as written in the table
// (lowercase), params as written in the URL, no empty segments / trailing slash. null = no page
// (the not-found page keeps the address). Idempotent: canonicalPath(canonicalPath(p)) === its input.
export function canonicalPath(pathname: string): string | null {
  const m = matchPage(pathname)
  if (!m) return null
  const actual = pathname.split('/').filter(Boolean)
  const pattern = m.row.path.split('/').filter(Boolean)
  if (actual.length !== pattern.length) return null
  return `/${pattern.map((seg, i) => (seg.startsWith(':') ? (actual[i] ?? seg) : seg)).join('/')}`
}
