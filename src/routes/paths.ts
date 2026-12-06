import type { TvId } from '../types/series'
import type { PAGES } from './pages'

// Typed app routes (v0.4.152): a mistyped or hand-built path fails to compile. Paths are
// basename-relative (the router adds the sub-path), so they're never absolute app URLs.

// The static page paths, from the one page table (a new PAGES row extends them); the `/shows/:id`
// row is a ShowPath instead
type RoutePath = (typeof PAGES)[number]['path']
export type PagePath = Exclude<RoutePath, `${string}:${string}`>

// A show's page. Branded: made only by showPath(), so the id is always a TvId
export type ShowPath = `/shows/${number}` & { readonly __route: 'show' }

// A page with a query string. Branded like ShowPath: made only in routes/search.ts (pageLink(), and
// showsTo() for showsLink()'s legacy `?` form) — so a hand-built query never compiles
export type ShowsTo = { pathname: '/shows'; search: `?${string}` } & { readonly __route: 'shows' }
export type StatsTo = { pathname: '/stats'; search: `?${string}` } & { readonly __route: 'stats' }

// Everything the app navigates or links to
export type AppTo = PagePath | ShowPath | ShowsTo | StatsTo

// The one builder for a show URL
export const showPath = (tvId: TvId): ShowPath => `/shows/${tvId}` as ShowPath
