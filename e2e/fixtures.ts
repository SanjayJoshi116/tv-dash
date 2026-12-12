import zlib from 'node:zlib'
import { test as base, expect, type Locator, type Page } from '@playwright/test'
// Synthetic CSV for the e2e suite — `csv()` adds the header shared with the unit tests
// (generator FIELDNAMES order, tools/tvdash_gen/core.py), so the column contract lives in one TS place
import { csv } from '../src/utils/parseSeriesCsv.fixture'
import { SETTINGS_KEY } from '../src/utils/settings'
import { CSV_FILE } from '../src/constants/csvFile'
import { THEMES } from '../src/themes'
import type { ThemeName } from '../src/types/theme'

// Posters must be https on image.tmdb.org (the parser's allow-list, v0.4.113), so both test posters
// are TMDB-shaped URLs the `page` fixture serves itself (every rendition: srcset asks for w92–w500).
// No real request leaves the browser; deterministic (no 404 / network error in the console).
const TMDB_POSTERS = 'https://image.tmdb.org/t/p'
// 1×1 PNG — a poster that always loads (CORS-allowed, so the poster tint can read it)
export const GOOD_POSTER = `${TMDB_POSTERS}/w500/e2e-good-poster.png`
const GOOD_POSTER_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64'
)
// Served as a non-image body → the <img> fails to decode → onError
export const BROKEN_POSTER = `${TMDB_POSTERS}/w500/e2e-broken.jpg`

export interface Row {
  id: number | string
  name: string
  status?: string
  lang?: string
  seasons?: string
  runtime?: string
  year?: string
  rating?: string
  poster?: string
  age?: string
  seasonsWatched?: string
  episodesWatched?: string
  totalEpisodes?: string
  runtimeWatched?: string
  firstAirDate?: string
  // Last Watched (YYYY-MM-DD); '' = unknown, like rows written before v0.4.182
  lastWatched?: string
  // Partial Season (`S3:5/8`); '' = none
  partialSeason?: string
  // Comma-separated, written as one quoted CSV field
  genres?: string
  keywords?: string
  creators?: string
  networks?: string
}

// One CSV data row (TEST_CSV, or a spec's own `csv` option) — only the fields a test is about
export function row(r: Row): string {
  const d = {
    lang: 'en',
    seasons: '3',
    runtime: '45',
    year: '2015',
    rating: '7.5',
    poster: GOOD_POSTER,
    age: 'TV-14',
    seasonsWatched: '1',
    episodesWatched: '10',
    totalEpisodes: '30',
    runtimeWatched: '450',
    firstAirDate: '2015-03-01',
    lastWatched: '',
    partialSeason: '',
    genres: 'Drama',
    keywords: 'kw',
    status: 'Ended',
    creators: 'Someone',
    networks: 'Net',
    ...r,
  }
  return [
    d.id,
    d.name,
    d.lang,
    d.seasons,
    d.runtime,
    d.year,
    `"${d.genres}"`,
    `"${d.creators}"`,
    `"${d.networks}"`,
    d.status,
    d.totalEpisodes,
    '2016-01-01',
    '12.5',
    '100',
    d.rating,
    '"A, B"',
    `"${d.keywords}"`,
    d.firstAirDate,
    'An overview',
    '',
    `"${d.poster}"`,
    d.age,
    `"${d.seasonsWatched}"`,
    d.episodesWatched,
    d.runtimeWatched,
    d.lastWatched,
    d.partialSeason,
  ].join(',')
}

// A plain library of `n` shows (Show 1…n): the shrink guard's cases need more shows than TEST_CSV
// has to lose 10 of them
export const testLibrary = (n: number) =>
  csv(...Array.from({ length: n }, (_, i) => row({ id: i + 1, name: `Show ${i + 1}`, poster: '' })))

// Not a library: a header without the required columns (and a row, so it isn't an empty file)
export const NOT_A_LIBRARY_CSV = 'ID,Title\n1,Show A\n'

// 6 valid shows covering every "unknown value" path and each progress state (not started:
// Unknowny, Huge; in progress: Alpha, Fraction, Newbie; completed: Finished), plus 3 rows the parser must skip
export const TEST_CSV = csv(
  // Alpha: an '&' genre and a hostile keyword for the cross-navigation link tests
  row({
    id: 1,
    name: 'Alpha',
    rating: '8.5',
    poster: BROKEN_POSTER,
    genres: 'Drama,Sci-Fi & Fantasy',
    keywords: 'kw,javascript:alert(1)',
    partialSeason: 'S2:3', // in progress, no episode count (Next stays Season 2)
  }),
  row({
    id: 2,
    name: 'Unknowny',
    lang: 'N/A',
    seasons: '',
    runtime: '-5',
    year: '',
    rating: '0',
    poster: '',
    age: 'N/A',
    seasonsWatched: '',
    episodesWatched: '0',
    runtimeWatched: '0',
    firstAirDate: '',
  }),
  // Completed (watched = total): one show per progress state. Kept before the last 3 rows, so
  // Recently Watched (the last 3) and every Highlight stay the same
  row({
    id: 6,
    name: 'Finished',
    year: '2010',
    rating: '7.2',
    episodesWatched: '30',
    totalEpisodes: '30',
  }),
  row({
    id: 3,
    name: 'Fraction',
    seasons: '2.5',
    runtime: '0',
    year: '2020',
    rating: '7.0',
    episodesWatched: '5',
    totalEpisodes: '10',
    // Last watched before its last episode aired (2016-01-01): "New episodes" on Continue Watching
    lastWatched: '2015-06-01',
  }),
  row({
    id: 4,
    name: 'Huge',
    seasons: '1e7',
    year: '2022',
    rating: '9.1',
    poster: BROKEN_POSTER,
    seasonsWatched: '',
    episodesWatched: '0',
    runtimeWatched: '0',
  }),
  row({
    id: 5,
    name: 'Newbie',
    year: '2024',
    rating: '6.0',
    runtime: '30',
    runtimeWatched: '3000',
    episodesWatched: '20',
    totalEpisodes: '40',
    lastWatched: '2027-02-01',
    partialSeason: 'S2:5/8', // in progress, with its episode count
  }),
  '6,Too,Few,Fields', // wrong field count
  row({ id: 1, name: 'Alpha Duplicate' }), // duplicate TV ID
  row({ id: 'abc', name: 'Bad Id' }) // invalid TV ID
)

// Every test fails on a console error / uncaught exception. `csv` is the CSV served for
// tv_series.csv — TEST_CSV by default; `test.use({ csv: null })` lets the real file through.
// `allowConsoleErrors`: one pattern for errors a test provokes on purpose (default none), e.g.
// `test.use({ allowConsoleErrors: /boom/ })` in a spec that forces a crash. A RegExp, not an
// array — Playwright reads an array option value as a `[value, options]` tuple.
// Path-agnostic, so it also matches the CSV under a sub-path base (/sub/tv_series.csv)
export const CSV_GLOB = `**/${CSV_FILE}`

// Fixture routes: `body` for tv_series.csv (null = real file) + the good and broken posters (any
// rendition). A spec's own later route on the TMDB host takes precedence (Playwright: newest first)
export async function serveFixtures(page: Page, body: string | null) {
  if (body != null)
    await page.route(CSV_GLOB, (r) => r.fulfill({ status: 200, contentType: 'text/csv', body }))
  const cors = { 'Access-Control-Allow-Origin': '*' }
  await page.route(`${TMDB_POSTERS}/*/e2e-good-poster.png`, (r) =>
    r.fulfill({ status: 200, contentType: 'image/png', headers: cors, body: GOOD_POSTER_PNG })
  )
  await page.route(`${TMDB_POSTERS}/*/e2e-broken.jpg`, (r) =>
    r.fulfill({ status: 200, contentType: 'image/png', headers: cors, body: 'not a png' })
  )
}

// `theme` option: every page.goto gets `?theme=<name>` (the URL override — applied for that load,
// never saved), so a test runs in a theme without driving the selector or touching storage.
export function withThemeParam(url: string, theme: string): string {
  const hashAt = url.indexOf('#')
  const [base, hash] = hashAt < 0 ? [url, ''] : [url.slice(0, hashAt), url.slice(hashAt)]
  return `${base}${base.includes('?') ? '&' : '?'}theme=${encodeURIComponent(theme)}${hash}`
}
function applyTheme(page: Page, theme: string | null) {
  if (theme == null) return
  const goto = page.goto.bind(page)
  page.goto = (url, options) => goto(withThemeParam(url, theme), options)
}

// The host's network adapter changed mid-request (Windows, Wi-Fi / VPN switches): never app-caused,
// so it doesn't fail whichever test happened to be running. Every other console error still does
const HOST_NETWORK_BLIP = /net::ERR_NETWORK_CHANGED/

// `newTab()`: another page in the same browser context (shares localStorage, gets `storage`
// events) with the same fixture routes and console-error check as `page`.
export const test = base.extend<{
  csv: string | null
  theme: string | null
  allowConsoleErrors: RegExp | null
  watchConsole: (page: Page) => void
  newTab: () => Promise<Page>
}>({
  csv: [TEST_CSV, { option: true }],
  theme: [null, { option: true }],
  allowConsoleErrors: [null, { option: true }],
  watchConsole: [
    async ({ allowConsoleErrors }, use) => {
      const errors: string[] = []
      const record = (text: string) => {
        if (!allowConsoleErrors?.test(text) && !HOST_NETWORK_BLIP.test(text)) errors.push(text)
      }
      await use((page) => {
        page.on('console', (m) => {
          if (m.type() === 'error') record(m.text())
        })
        page.on('pageerror', (e) => record(String(e)))
      })
      expect(errors, 'console errors').toEqual([])
    },
    { auto: true },
  ],
  page: async ({ page, csv, theme, watchConsole }, use) => {
    watchConsole(page)
    applyTheme(page, theme)
    await serveFixtures(page, csv)
    await use(page)
  },
  newTab: async ({ context, csv, theme, watchConsole }, use) => {
    await use(async () => {
      const tab = await context.newPage()
      watchConsole(tab)
      applyTheme(tab, theme)
      await serveFixtures(tab, csv)
      return tab
    })
  },
})
export { expect }
export type { Page }

export const content = (page: Page): Locator => page.locator('.ant-layout-content')
// Header title (AppLayout's level-4 Title) and a desktop sidebar nav item
export const header = (page: Page, name: string): Locator =>
  page.locator('.ant-layout-header').getByRole('heading', { name })
export const sidebarItem = (page: Page, name: string): Locator =>
  page.locator('.ant-layout-sider').getByRole('menuitem', { name })
export const scrollContent = (page: Page, y: number) =>
  content(page).evaluate((el, top) => el.scrollTo(0, top), y)
// Mobile BottomNav (below lg)
export const bottomNav = (page: Page): Locator =>
  page.locator('nav').filter({ has: page.getByRole('button', { name: 'Dashboard' }) })
// Whole-text match for `hasText` — the text is escaped, so labels with ( ) + ? . match literally
// A label as a literal RegExp fragment — never interpolate a label into a RegExp raw
const escapeRegExp = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
export const exactText = (text: string): RegExp => new RegExp(`^${escapeRegExp(text)}$`)

// Each element's text without its aria-hidden parts (e.g. a poster placeholder's initials): what a
// reader sees as the item's name. Poll it: `expect.poll(() => shownTexts(rows)).toEqual([…])`
export const shownTexts = (locator: Locator): Promise<string[]> =>
  locator.evaluateAll((els) =>
    els.map((el) => {
      const copy = el.cloneNode(true) as HTMLElement
      copy.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove())
      return copy.textContent ?? ''
    })
  )

// Show cards / rows in the page content: links to /shows/<id> (ShowLink) — tag / bar links go to
// /shows?… and don't match. Their accessible name starts with the show name ("Alpha, 2015, rated …")
export const SHOW_LINK = 'a[href*="/shows/"][aria-label]'
export const showCards = (page: Page): Locator => content(page).locator(SHOW_LINK)
// A show link by name (optionally with a Dashboard prefix: "Top Rated: Huge") — the accessible name
// continues with ", year, …" or ends there
export const showLinkNamed = (scope: Page | Locator, name: string): Locator =>
  scope.getByRole('link', { name: new RegExp(`^${escapeRegExp(name)}(,|$)`) })
// The quick switcher's search field (Ctrl/⌘ K dialog)
// A removable filter chip (Shows / Statistics filter bars) by its exact label, and its close button
export const filterChip = (page: Page, label: string): Locator =>
  content(page)
    .locator('.ant-tag:has(.ant-tag-close-icon)')
    .filter({ hasText: exactText(label) })
export const removeFilterChip = (page: Page, label: string): Promise<void> =>
  filterChip(page, label).locator('.ant-tag-close-icon').click()

export const quickSwitcherInput = (page: Page): Locator => page.locator('#quick-switcher-input')
// The show name part of a card's accessible name
export const cardName = (label: string | null): string | null =>
  label == null ? null : (label.split(', ')[0] ?? null)
// ── Reads that wait (v0.4.167) ───────────────────────────────────────────────────────────────
// Raw DOM reads (evaluateAll, allTextContents, boundingBox) run once, so right after a goto or a
// remount they can see [] / null. These retry (expect.poll) until the value is non-empty (unless
// allowEmpty) and the same on two consecutive reads. Specs use them instead of the raw reads (lint).
// `once`: a single read, for a call already inside an expect.poll (which retries it anyway) — lint
// flags `{ once: true }` anywhere else. A read that never settles fails with the last value read.
export type StableOptions = { allowEmpty?: boolean; once?: boolean }
async function stableRead<T>(
  read: () => Promise<T>,
  { allowEmpty = false, once = false }: StableOptions = {}
): Promise<T> {
  if (once) return read()
  let previous: string | undefined
  let value: T | undefined
  try {
    await expect
      .poll(async () => {
        value = await read()
        const key = JSON.stringify(value)
        const empty = value == null || (Array.isArray(value) && value.length === 0)
        const stable = (allowEmpty || !empty) && key === previous
        previous = key
        return stable
      })
      .toBe(true)
  } catch (err) {
    const why = allowEmpty ? 'kept changing' : 'stayed empty or kept changing'
    throw new Error(`stable read never settled (${why}) — last value: ${previous ?? 'none'}`, {
      cause: err,
    })
  }
  return value as T
}
// A list read off every matching element (evaluateAll), once it has settled
export const stableList = <T>(
  locator: Locator,
  read: (els: (SVGElement | HTMLElement)[]) => T[],
  options?: StableOptions
): Promise<T[]> => stableRead(() => locator.evaluateAll(read), options)
// The elements' text contents / rendered texts (innerText), once settled
export const stableTexts = (locator: Locator, options?: StableOptions): Promise<string[]> =>
  stableRead(() => locator.allTextContents(), options)
export const stableInnerTexts = (locator: Locator, options?: StableOptions): Promise<string[]> =>
  stableRead(() => locator.allInnerTexts(), options)
// A bounding box that exists and has stopped moving (null — detached / remounting — never counts)
type Box = { x: number; y: number; width: number; height: number }
export const stableBox = (locator: Locator): Promise<Box> =>
  stableRead(() => locator.boundingBox()) as Promise<Box>

// Show names in display order from links' accessible names (cards, Continue Watching rows);
// showCardOrder / showCardNames (sorted) for the Shows grid
export const cardOrder = (links: Locator, options?: StableOptions): Promise<(string | null)[]> =>
  stableList(links, (els) => els.map((e) => e.getAttribute('aria-label')), options).then((ls) =>
    ls.map(cardName)
  )
export const showCardOrder = (page: Page, options?: StableOptions): Promise<(string | null)[]> =>
  cardOrder(showCards(page), options)
export const showCardNames = async (page: Page): Promise<(string | null)[]> =>
  (await showCardOrder(page)).sort()
// Dashboard's Continue Watching section (heading + order toggle + rows)
export const continueSection = (page: Page): Locator =>
  page.getByRole('heading', { name: 'Continue Watching', level: 5 }).locator('xpath=../..')

// antd Select by its input id; pickOption opens it, clicks the exact option and closes the dropdown
export const selectById = (page: Page, id: string): Locator =>
  page.locator('.ant-select', { has: page.locator(`#${id}`) })
// Opens an antd Select's dropdown; `selectOptions` = the open dropdown's options
export const openSelect = (page: Page, id: string): Promise<void> =>
  selectById(page, id).locator('.ant-select-selector').click()
export const selectOptions = (page: Page, hasText?: string | RegExp): Locator =>
  page.locator('.ant-select-dropdown:visible .ant-select-item-option', hasText ? { hasText } : {})
// The option by its name — exact, with or without a facet count ("Drama · 42", Shows filters)
export async function pickOption(page: Page, id: string, option: string): Promise<void> {
  await openSelect(page, id)
  await selectOptions(page, new RegExp(`^${escapeRegExp(option)}( · [0-9,]+)?$`)).click()
  await page.keyboard.press('Escape')
}

export const themeSelect = (page: Page): Locator => selectById(page, 'theme-select')
export const selectedTheme = (page: Page): Locator =>
  themeSelect(page).locator('.ant-select-selection-item')

// Picks a theme in the header selector (exact option text) and waits until it's selected
export async function pickTheme(page: Page, name: string): Promise<void> {
  await themeSelect(page).click()
  await page
    .locator('.ant-select-item-option')
    .filter({ hasText: exactText(name) })
    .click()
  await expect(selectedTheme(page)).toHaveText(name)
}

// Saved theme before every page load (incl. reloads) — use only where it must stay fixed
export async function saveTheme(page: Page, themeName: string): Promise<void> {
  await page.addInitScript(
    ([key, name]) => localStorage.setItem(key, JSON.stringify({ themeName: name })),
    [SETTINGS_KEY, themeName] as const
  )
}

// <html> painted in a theme (color scheme + contentBg), by name
export async function expectThemePainted(page: Page, name: ThemeName): Promise<void> {
  await expectDocTheme(page, THEMES[name].isDark ? 'dark' : 'light', rgb(THEMES[name].contentBg))
}

// Writes tvdash-settings once (after loading `/`, so the origin's storage exists); the caller
// reloads / navigates. For a value that must survive every reload use saveTheme.
export async function seedSettings(page: Page, settings: Record<string, unknown>): Promise<void> {
  await page.goto('/')
  await page.evaluate(([key, value]) => localStorage.setItem(key, value), [
    SETTINGS_KEY,
    JSON.stringify(settings),
  ] as const)
}
// Parsed tvdash-settings, or null when nothing is saved
export const storedSettings = (page: Page): Promise<Record<string, unknown> | null> =>
  page.evaluate((key) => {
    const raw = localStorage.getItem(key)
    return raw === null ? null : JSON.parse(raw)
  }, SETTINGS_KEY)

// Counts `storage` events the page receives from now on — wait on storageEvents() so an assertion
// about another tab's write can't pass before the event has arrived
type StorageCountWindow = { __storageEvents: number }
export async function countStorageEvents(page: Page): Promise<void> {
  await page.evaluate(() => {
    const w = window as unknown as StorageCountWindow
    w.__storageEvents = 0
    addEventListener('storage', () => {
      w.__storageEvents++
    })
  })
}
export const storageEvents = (page: Page): Promise<number> =>
  page.evaluate(() => (window as unknown as StorageCountWindow).__storageEvents)

// Counts document.startViewTransition calls from the next page load on (page transitions; no
// timing assertions). Call before page.goto
type ViewTransitionCountWindow = { __viewTransitions: number }
export async function countViewTransitions(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const w = window as unknown as ViewTransitionCountWindow
    w.__viewTransitions = 0
    const d = document as unknown as { startViewTransition?: (cb: () => unknown) => unknown }
    const original = d.startViewTransition?.bind(document)
    if (!original) return
    d.startViewTransition = (cb) => {
      w.__viewTransitions += 1
      return original(cb)
    }
  })
}
export const viewTransitions = (page: Page): Promise<number> =>
  page.evaluate(() => (window as unknown as ViewTransitionCountWindow).__viewTransitions)

// Serves `export function <exportName>() { <body> }` in place of a source module (Vite dev serves
// /src/... as ES modules) — forces a crash with no test hooks in app code. The trailing * covers
// ?t= / ?v= queries.
export async function crashModule(
  page: Page,
  file: string,
  exportName: string,
  body: string
): Promise<void> {
  await page.route(`**/src/${file}*`, (r) =>
    r.fulfill({
      status: 200,
      contentType: 'application/javascript',
      body: `export function ${exportName}() { ${body} }`,
    })
  )
}

// allowConsoleErrors for a provoked crash: the spec's own marker (e.g. 'boom: page crash') plus
// the reports React / React Router log for any caught render error — whichever component or
// error layer logs them, so a new boundary or a rename doesn't widen every spec's pattern.
export const allowProvokedErrors = (marker: string): RegExp =>
  new RegExp(`${marker}|The above error occurred|React Router caught`)

// #rrggbb → the computed-style `rgb(r, g, b)` string
export function rgb(hex: string): string {
  const n = parseInt(hex.slice(1), 16)
  return `rgb(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255})`
}

// <html> color-scheme + background as AppThemeProvider / the boot script set them (`bg` = rgb())
export async function expectDocTheme(
  page: Page,
  scheme: 'dark' | 'light',
  bg: string
): Promise<void> {
  const html = page.locator('html')
  await expect(html).toHaveCSS('color-scheme', scheme)
  await expect(html).toHaveCSS('background-color', bg)
}

// Window flag that a reload would clear — proves a change was applied live
type NoReloadWindow = { __noReload?: boolean }
export async function markNoReload(page: Page): Promise<void> {
  await page.evaluate(() => {
    ;(window as NoReloadWindow).__noReload = true
  })
}
export const stillNoReload = (page: Page): Promise<boolean | undefined> =>
  page.evaluate(() => (window as NoReloadWindow).__noReload)

// Same DOM node across a navigation (same page instance, no remount): mark it, navigate, check
type MarkedNode = HTMLElement & { __mark?: boolean }
export async function markNode(locator: Locator): Promise<void> {
  await locator.evaluate((el) => {
    ;(el as MarkedNode).__mark = true
  })
}
export const isMarkedNode = (locator: Locator): Promise<boolean | undefined> =>
  locator.evaluate((el) => (el as MarkedNode).__mark)

// Holds matching requests until the returned `release()` is called. Register it after the
// fixture's routes: it runs first, then `fallback()` hands the request on (fixture or network).
export async function holdRoute(page: Page, url: string): Promise<() => void> {
  let release!: () => void
  const gate = new Promise<void>((r) => {
    release = r
  })
  await page.route(url, async (route) => {
    await gate
    await route.fallback()
  })
  return release
}
// A missing / broken poster's initials placeholder (PosterPlaceholder)
export const posterPlaceholder = (scope: Locator): Locator =>
  scope.locator('[data-poster-placeholder]')

// ── DOM-change recorder (v0.4.167) ──────────────────────────────────────────────────────────
// Records `read()` (run in the page) on every DOM change from before the app loads, keeping a value
// only when it differs from the last one kept (`initial` = the value assumed before the first
// change); null / undefined / '' are skipped. For values a single read could miss (a quick parse's
// progress texts, a remount's first frame, a StrictMode flicker). `read` must be self-contained —
// it is serialized into the page.
type Recorded = string | number | boolean
type RecorderWindow = Window & { __tvdashRecord?: Record<string, Recorded[]> }
// `attributes`: also on attribute changes (a style / class flip) — off by default, since antd's
// motion classes change constantly.
export async function recordOnMutation<T extends Recorded>(
  page: Page,
  name: string,
  read: () => T | null | undefined,
  { initial, attributes = false }: { initial?: T; attributes?: boolean } = {}
): Promise<void> {
  await page.addInitScript(
    ({ name, src, initial, attributes }) => {
      const store = ((window as RecorderWindow).__tvdashRecord ??= {})
      const seen: Recorded[] = (store[name] = [])
      // The spec's read function, rebuilt in the page (no CSP here blocks it)
      const readFn = new Function(`return (${src})`)() as () => Recorded | null | undefined
      let last: Recorded | null = initial
      new MutationObserver(() => {
        const value = readFn()
        if (value == null || value === '' || value === last) return
        last = value
        seen.push(value)
      }).observe(document, { childList: true, subtree: true, attributes, characterData: true })
    },
    { name, src: read.toString(), initial: initial ?? null, attributes }
  )
}
// Everything recorded under `name` so far
export const recorded = <T extends Recorded>(page: Page, name: string): Promise<T[]> =>
  page.evaluate(
    (name) => ((window as RecorderWindow).__tvdashRecord?.[name] ?? []) as Recorded[],
    name
  ) as Promise<T[]>

// A solid-color PNG (w × h) — real image bytes for route-served posters (e.g. the poster tint)
export function solidPng(r: number, g: number, b: number, w = 24, h = 36): Buffer {
  const crcTable = Array.from({ length: 256 }, (_, n) => {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    return c >>> 0
  })
  const crc = (buf: Buffer) => {
    let c = 0xffffffff
    for (const byte of buf) c = crcTable[(c ^ byte) & 255]! ^ (c >>> 8)
    return (c ^ 0xffffffff) >>> 0
  }
  const chunk = (type: string, data: Buffer) => {
    const len = Buffer.alloc(4)
    len.writeUInt32BE(data.length)
    const body = Buffer.concat([Buffer.from(type, 'ascii'), data])
    const sum = Buffer.alloc(4)
    sum.writeUInt32BE(crc(body))
    return Buffer.concat([len, body, sum])
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(w, 0)
  ihdr.writeUInt32BE(h, 4)
  ihdr[8] = 8 // bit depth
  ihdr[9] = 2 // RGB
  const rowBytes = Buffer.concat([
    Buffer.from([0]),
    Buffer.from(Array.from({ length: w }, () => [r, g, b]).flat()),
  ])
  const raw = Buffer.concat(Array.from({ length: h }, () => rowBytes))
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

// Client-side navigation (react-router listens to popstate) — the page component is NOT remounted
export async function spaNavigate(page: Page, to: string): Promise<void> {
  await page.evaluate((p) => {
    // A new history entry the way React Router pushes one: its own `key` (scroll positions are
    // stored per key — `{}` would reuse the initial entry's 'default' key) and the next `idx`
    const idx = ((history.state as { idx?: number } | null)?.idx ?? 0) + 1
    history.pushState({ usr: null, key: Math.random().toString(36).slice(2, 10), idx }, '', p)
    dispatchEvent(new PopStateEvent('popstate'))
  }, to)
}

export function descriptionValue(page: Page, label: string): Locator {
  return page
    .locator('.ant-descriptions-item', {
      has: page.locator('.ant-descriptions-item-label', { hasText: exactText(label) }),
    })
    .locator('.ant-descriptions-item-content')
}

export function statistic(page: Page, title: string): Locator {
  return page.locator('.ant-statistic', {
    has: page.locator('.ant-statistic-title', { hasText: title }),
  })
}

// Page visibility under test control: after controlVisibility (an init script — call before
// page.goto), setVisibility(page, s) flips document.visibilityState and fires visibilitychange,
// like switching tabs
export async function controlVisibility(page: Page) {
  await page.addInitScript(() => {
    let state: DocumentVisibilityState = 'visible'
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => state })
    ;(
      window as unknown as { __setVisibility: (s: DocumentVisibilityState) => void }
    ).__setVisibility = (s) => {
      state = s
      document.dispatchEvent(new Event('visibilitychange'))
    }
  })
}
export const setVisibility = (page: Page, s: 'hidden' | 'visible') =>
  page.evaluate(
    (v) => (window as unknown as { __setVisibility: (s: string) => void }).__setVisibility(v),
    s
  )

// Playwright can't drive Chromium's File System Access picker, which the app prefers: remove it
// (this document and every later one) so "Open CSV file…" uses the hidden <input type=file>
export async function disableFilePicker(page: Page) {
  const remove = () => {
    delete (window as { showOpenFilePicker?: unknown }).showOpenFilePicker
  }
  await page.addInitScript(remove)
  await page.evaluate(remove)
}
