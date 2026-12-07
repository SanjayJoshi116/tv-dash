import { describe, expectTypeOf, it } from 'vitest'
import type { Bucket, IsoDate, KnownStatus, TvData, TvId, TvSeries } from './series'
import type { NumericSortKey, SortKey } from './filters'
import type { PersonalEntry } from './personal'
import type { ThemeName } from './theme'
import type { DataSource } from '../context/useTvDataContext'
import type { AppTo, ShowPath, StatsTo } from '../routes/paths'
import { pageLink } from '../routes/search'
import { showPath } from '../routes/paths'
import { STATUSES } from '../constants/colors'
import { SORT_OPTIONS } from '../constants/labels'
import { THEMES } from '../themes'
import { makeSeries } from '../utils/series.fixture'
import type { PAGE_SHORTCUTS, ShowDetailShortcutKey } from '../constants/shortcuts'

// Type-level guarantees (v0.4.162). Checked by `tsc -b` (npm run build, CI), not by Vitest: the
// assertions are no-ops at runtime. A `@ts-expect-error` line that starts compiling is reported as
// an unused directive — that is the failure. Assert behavior (assignable or not, key sets), never
// printed type text. Exhaustiveness of module-private tables (SORT_LABELS: Record<SortKey, …>,
// GENRE_COLORS / THEME_DEFS: `satisfies Record<…>`) is enforced at their declarations.

const show: TvSeries = makeSeries()
const data: TvData = [show]

describe('sort keys', () => {
  it('NumericSortKey: only number-or-null TvSeries fields', () => {
    expectTypeOf<'voteAverage'>().toExtend<NumericSortKey>()
    // @ts-expect-error a string field is not a numeric sort key
    const bad: NumericSortKey = 'name'
    void bad
  })

  it('the sort options cover SortKey exactly', () => {
    expectTypeOf<(typeof SORT_OPTIONS)[number]['value']>().toEqualTypeOf<SortKey>()
  })
})

describe('statuses', () => {
  it('status takes any string but keeps the known ones', () => {
    expectTypeOf<string>().toExtend<TvSeries['status']>()
    expectTypeOf<KnownStatus>().toExtend<TvSeries['status']>()
    expectTypeOf<'Ended'>().toExtend<KnownStatus>()
  })

  it('STATUSES has exactly one row per KnownStatus', () => {
    expectTypeOf<keyof typeof STATUSES>().toEqualTypeOf<KnownStatus>()
  })
})

describe('read-only data', () => {
  it('a data array and its rows cannot be changed', () => {
    // Never called: only type-checked (it would really mutate at runtime)
    const mutate = () => {
      // @ts-expect-error TvData has no push
      data.push(show)
      // @ts-expect-error TvData has no in-place sort
      data.sort()
      // @ts-expect-error row fields are read-only
      show.name = 'x'
      // @ts-expect-error list fields are read-only too
      show.genres.push('Drama')
    }
    void mutate
  })
})

describe('brands', () => {
  it('TvId and IsoDate are not plain numbers / strings', () => {
    expectTypeOf<TvId>().toExtend<number>()
    expectTypeOf<IsoDate>().toExtend<string>()
    // @ts-expect-error a plain number is not a TvId (only the parser / parseTvId make one)
    const id: TvId = 1
    // @ts-expect-error a plain string is not an IsoDate
    const date: IsoDate = '2024-01-01'
    void id
    void date
  })
})

describe('routes', () => {
  it('showPath() makes a ShowPath; a hand-built path does not compile', () => {
    expectTypeOf(showPath(show.tvId)).toEqualTypeOf<ShowPath>()
    expectTypeOf<ShowPath>().toExtend<AppTo>()
    // @ts-expect-error not an app route
    const wrong: AppTo = '/show/1'
    // @ts-expect-error a show URL only comes from showPath()
    const handBuilt: AppTo = `/shows/${show.tvId}`
    void wrong
    void handBuilt
  })

  it('a query comes only from pageLink(); a hand-built one does not compile', () => {
    expectTypeOf(pageLink('statistics', { tab: 'ratings' })).toExtend<AppTo>()
    expectTypeOf<StatsTo>().toExtend<AppTo>()
    // @ts-expect-error a Statistics query only comes from pageLink()
    const stats: AppTo = { pathname: '/stats', search: '?tab=x' }
    // @ts-expect-error a Shows query only comes from pageLink() / showsLink()
    const shows: AppTo = { pathname: '/shows', search: '?q=x' }
    // @ts-expect-error not a chart tab
    pageLink('statistics', { tab: 'genres' })
    void stats
    void shows
  })
})

describe('Bucket', () => {
  it('extras are required and typed; no extras means key / value only', () => {
    expectTypeOf<Bucket<string, { min: number }>>().toHaveProperty('min').toEqualTypeOf<number>()
    expectTypeOf<Bucket<number>['key']>().toEqualTypeOf<number>()
    // @ts-expect-error an extra declared in X must be present
    const missing: Bucket<string, { min: number }> = { key: 'a', value: 1 }
    // @ts-expect-error a plain Bucket has no extra fields
    const extra: Bucket<string> = { key: 'a', value: 1, min: 0 }
    void missing
    void extra
  })
})

describe('themes', () => {
  it('THEMES has exactly one entry per ThemeName', () => {
    expectTypeOf<keyof typeof THEMES>().toEqualTypeOf<ThemeName>()
  })
})

describe('personal data', () => {
  it('optional fields are absent or set, never undefined (exactOptionalPropertyTypes)', () => {
    const ok: PersonalEntry = { updatedAt: 1, favorite: true }
    // @ts-expect-error favorite is `true` or absent
    const undef: PersonalEntry = { updatedAt: 1, favorite: undefined }
    // @ts-expect-error favorite is never false
    const falsy: PersonalEntry = { updatedAt: 1, favorite: false }
    void ok
    void undef
    void falsy
  })
})

describe('data source phases', () => {
  it('each source kind has only its own phases', () => {
    const site: DataSource = { kind: 'site', phase: 'stale' }
    const local: DataSource = {
      kind: 'local',
      phase: 'following',
      name: 'a.csv',
      size: 1,
      openedAt: 1,
    }
    // @ts-expect-error a local file is never "out of date" (only the site's saved copy is)
    const staleLocal: DataSource = {
      kind: 'local',
      phase: 'stale',
      name: 'a.csv',
      size: 1,
      openedAt: 1,
    }
    // @ts-expect-error the site's CSV is never followed
    const followedSite: DataSource = { kind: 'site', phase: 'following' }
    // @ts-expect-error the demo set has one phase
    const bootingDemo: DataSource = { kind: 'demo', phase: 'booting' }
    // @ts-expect-error every source has a phase
    const noPhase: DataSource = { kind: 'site' }
    void site
    void local
    void staleLocal
    void followedSite
    void bootingDemo
    void noPhase
  })
})

describe('Show Detail shortcut owners', () => {
  it("each owner's handler map must cover exactly its own keys", () => {
    expectTypeOf<ShowDetailShortcutKey<'watchOrder'>>().toEqualTypeOf<'[' | ']'>()
    expectTypeOf<ShowDetailShortcutKey<'yourTake'>>().toEqualTypeOf<
      'f' | '1' | '2' | '3' | '4' | '5' | 'n'
    >()
    // Every Show Detail item has an owner: one added without it would be in neither handler map
    expectTypeOf<ShowDetailShortcutKey>().toEqualTypeOf<
      (typeof PAGE_SHORTCUTS)['showDetail']['items'][number]['keys']
    >()
    const noop = () => {}
    // @ts-expect-error a yourTake map without `n` doesn't compile
    const missingYourTake: Record<ShowDetailShortcutKey<'yourTake'>, () => void> = {
      f: noop,
      '1': noop,
      '2': noop,
      '3': noop,
      '4': noop,
      '5': noop,
    }
    // @ts-expect-error a watchOrder map without `]` doesn't compile
    const missingWatchOrder: Record<ShowDetailShortcutKey<'watchOrder'>, () => void> = {
      '[': noop,
    }
    const extra: Record<ShowDetailShortcutKey<'watchOrder'>, () => void> = {
      '[': noop,
      ']': noop,
      // @ts-expect-error another owner's key is not part of the map
      f: noop,
    }
    void missingYourTake
    void missingWatchOrder
    void extra
  })
})

// The checks above are compile-time; one runtime case so Vitest lists the file
it('type guarantees compile', () => {
  expectTypeOf(data).toEqualTypeOf<TvData>()
})
