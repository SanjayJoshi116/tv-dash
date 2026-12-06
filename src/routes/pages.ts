import type { ComponentType } from 'react'
import { BarChartOutlined, DashboardOutlined, VideoCameraOutlined } from '@ant-design/icons'
import { DashboardSkeleton } from '../components/skeletons/DashboardSkeleton'
import { ShowsSkeleton } from '../components/skeletons/ShowsSkeleton'
import { ShowDetailSkeleton } from '../components/skeletons/ShowDetailSkeleton'
import { StatisticsSkeleton } from '../components/skeletons/StatisticsSkeleton'
import type { TvData } from '../types/series'
import { findShow, showName } from '../utils/derive'

// The one page table: a new page = one row. PageKey, PAGE_LOADERS (pageLoaders.ts), the router's
// page routes (App), the sidebar / bottom-nav items, page titles (pageTitleFor), the selected nav
// item and child → parent relations (matchPage.ts) are all derived from it. Row order = nav order,
// and match order (an exact row before a param row under it). Plain .ts (no JSX): icons are
// component types, rendered by the consumer. NotFoundPage isn't here — it's the `*` fallback.

export type PageModule = { default: ComponentType }

interface NavDef {
  label: string
  icon: ComponentType
  // Go-to shortcut (useHotkeys sequence): its handler, cheat-sheet entry and sidebar hint are
  // derived (NAV_SHORTCUTS, constants/shortcuts.ts)
  keys: string
}

// What a title function sees: the matched route params and the data (loading = still loading or
// only a big file's first rows)
export interface TitleInput {
  params: Readonly<Record<string, string | undefined>>
  data: TvData
  loading: boolean
}

interface PageDef {
  page: string
  path: string
  load: () => Promise<PageModule>
  // Page-shaped loading placeholder: the route's HydrateFallback (page code loading) — the page
  // passes the same one to DataGate (CSV loading). In the main bundle, like this table.
  skeleton: ComponentType
  // Present = a primary nav route (sidebar, bottom nav, fixed title)
  nav?: NavDef
  // A non-nav page's nav page (a nav PageKey: navKeyFor in matchPage.ts fails to compile otherwise): its nav item is selected, and its path
  // is the Back fallback
  parent?: string
  // Header + tab title; omitted = nav.label
  title?: string | ((m: TitleInput) => string)
  // A non-nav page's static name (cheat-sheet group, quick switcher); nav pages use nav.label
  label?: string
  // Other paths that lead here (lowercase, no params): replaced by `path`, query + hash kept
  // (AliasRedirect, routes/CanonicalPath.tsx)
  aliases?: readonly string[]
  // Opening a child page (Show Detail) from here keeps this page mounted but hidden, so Back
  // shows it again as it was (routes/KeptPage.tsx)
  keepAlive?: true
}

export const PAGES = [
  {
    page: 'dashboard',
    path: '/',
    load: () => import('../pages/DashboardPage').then((m) => ({ default: m.DashboardPage })),
    skeleton: DashboardSkeleton,
    nav: { label: 'Dashboard', icon: DashboardOutlined, keys: 'g d' },
    keepAlive: true,
  },
  {
    page: 'shows',
    path: '/shows',
    load: () => import('../pages/ShowsPage').then((m) => ({ default: m.ShowsPage })),
    skeleton: ShowsSkeleton,
    nav: { label: 'Shows', icon: VideoCameraOutlined, keys: 'g s' },
    aliases: ['/show'],
    keepAlive: true,
  },
  {
    page: 'showDetail',
    path: '/shows/:id',
    load: () => import('../pages/ShowDetailPage').then((m) => ({ default: m.ShowDetailPage })),
    skeleton: ShowDetailSkeleton,
    parent: 'shows',
    label: 'Show Detail',
    title: ({ params, data, loading }) => {
      if (loading) return 'Show Detail'
      const show = findShow(data, params.id)
      return show ? showName(show) : 'Show not found'
    },
  },
  {
    page: 'statistics',
    path: '/stats',
    load: () => import('../pages/StatisticsPage').then((m) => ({ default: m.StatisticsPage })),
    skeleton: StatisticsSkeleton,
    nav: { label: 'Statistics', icon: BarChartOutlined, keys: 'g t' },
    aliases: ['/statistics', '/stat'],
  },
] as const satisfies readonly PageDef[]

export type PageRow = (typeof PAGES)[number]
export type PageKey = PageRow['page']
export type NavPage = Extract<PageRow, { nav: NavDef }>

function hasNav(p: PageRow): p is NavPage {
  return 'nav' in p
}

export const NAV_PAGES: readonly NavPage[] = PAGES.filter(hasNav)

// A page's static name: its nav label, else its row label (title functions need data; this doesn't)
export function pageName(row: PageRow): string {
  return 'nav' in row ? row.nav.label : row.label
}
