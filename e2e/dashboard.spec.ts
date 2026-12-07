import {
  test,
  expect,
  content,
  CSV_GLOB,
  posterPlaceholder,
  SHOW_LINK,
  showLinkNamed,
  row,
  seedSettings,
  storedSettings,
  type Page,
  stableBox,
  stableList,
  type StableOptions,
} from './fixtures'
import { DASHBOARD_SECTIONS } from '../src/pages/dashboard/sections'
import { csv } from '../src/utils/parseSeriesCsv.fixture'

test.describe('CSV warning banner', () => {
  test('lists skipped rows by record number and can be dismissed', async ({ page }) => {
    await page.goto('/')
    const banner = page.locator('.ant-alert-warning')
    await expect(banner).toContainText('3 rows in tv_series.csv skipped')
    await expect(banner).toContainText(/record \d/)
    await expect(banner).not.toContainText(/line \d/)
    await expect(banner).toContainText('duplicate TV ID 1')
    await expect(banner).toContainText('invalid TV ID')
    // Summary by reason, fixed order
    await expect(page.locator('#csv-warnings-summary')).toHaveText(
      '1 wrong field count · 1 invalid TV ID · 1 duplicate TV ID'
    )
    await banner.locator('.ant-alert-close-icon').click()
    await expect(banner).toHaveCount(0)
    // Remembered for the same set of warnings
    await page.reload()
    await expect(page.getByText('Highlights')).toBeVisible()
    await expect(banner).toHaveCount(0)
    expect((await storedSettings(page))?.dismissedWarnings).toMatch(/^[0-9a-f]{8}$/)
  })

  test('Copy puts every warning on the clipboard', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    await page.goto('/')
    const banner = page.locator('#csv-warnings')
    await banner.getByRole('button', { name: 'Copy' }).click()
    await expect(page.getByText('Copied')).toBeVisible()
    const text = await page.evaluate(() => navigator.clipboard.readText())
    expect(text.split('\n')).toHaveLength(3)
    expect(text).toContain('duplicate TV ID 1')
  })

  test.describe('many skipped rows', () => {
    test.use({
      csv: csv(
        row({ id: 1, name: 'Alpha' }),
        ...Array.from({ length: 6 }, (_, i) => `${i + 10},Too,Few`)
      ),
    })

    test('Show all lists every skipped row in place', async ({ page }) => {
      await page.goto('/')
      const banner = page.locator('#csv-warnings')
      await expect(banner).toContainText('6 rows in tv_series.csv skipped')
      await expect(banner.getByRole('listitem')).toHaveCount(3)
      await expect(banner).not.toContainText('console')
      await banner.getByRole('button', { name: 'Show all 6' }).click()
      await expect(banner.getByRole('listitem')).toHaveCount(6)
    })
  })

  test.describe('poster URL allow-list', () => {
    const FOREIGN = 'https://tracker.example/pixel.gif'
    test.use({
      csv: csv(row({ id: 1, name: 'Alpha' }), row({ id: 2, name: 'Tracked', poster: FOREIGN })),
    })

    test('a foreign-host poster shows the placeholder, is never requested, and is reported', async ({
      page,
    }) => {
      const foreign: string[] = []
      page.on('request', (r) => {
        if (new URL(r.url()).hostname === 'tracker.example') foreign.push(r.url())
      })
      await page.goto('/shows')
      const tracked = showLinkNamed(page, 'Tracked')
      await expect(posterPlaceholder(tracked)).toHaveCount(1)
      await expect(tracked.locator('img')).toHaveCount(0)
      await expect(showLinkNamed(page, 'Alpha').locator('img')).toHaveCount(1) // TMDB poster still loads
      const banner = page.locator('#csv-warnings')
      await expect(banner).toContainText('1 row in tv_series.csv looks inconsistent')
      await expect(banner).toContainText(
        'record 2 (Tracked) — poster URL not allowed, placeholder shown'
      )
      await expect(banner).not.toContainText('tracker.example')
      await expect(page.locator('#csv-warnings-summary')).toHaveText('1 poster URL not allowed')
      expect(foreign).toEqual([])
    })
  })
})

// Highlights rotate by local day: these days are pinned in highlightCandidates.test.ts
// (2026-12-02 → Most Watched, Top Rated, Longest; 2026-12-01 → Top Rated, Newest Release, Longest)
const HIGHLIGHTS_DAY = new Date(2026, 11, 2, 12)
const OTHER_HIGHLIGHTS_DAY = new Date(2026, 11, 1, 12)

test.describe('Dashboard highlights', () => {
  test.beforeEach(async ({ page }) => {
    await page.clock.setFixedTime(HIGHLIGHTS_DAY)
  })

  test('pick the right shows, with poster fallback for a broken URL', async ({ page }) => {
    await page.goto('/')
    const most = showLinkNamed(page, 'Most Watched: Newbie')
    const top = showLinkNamed(page, 'Top Rated: Huge')
    const longest = showLinkNamed(page, 'Longest: Alpha')
    await expect(most).toBeVisible()
    await expect(top).toContainText('9.1 rating')
    await expect(longest).toContainText('in all')
    await expect(posterPlaceholder(top)).toHaveCount(1) // broken poster
    await expect(top.locator('img')).toHaveCount(0)
    await expect(most.locator('img')).toHaveCount(1) // good poster
    await expect(top).toHaveAttribute('href', '/shows/4')
    // Newbie is also the newest show: one show, one highlight
    await expect(showLinkNamed(page, 'Newest Release: Newbie')).toHaveCount(0)
  })

  test('another day, another set', async ({ page }) => {
    await page.clock.setFixedTime(OTHER_HIGHLIGHTS_DAY)
    await page.goto('/')
    await expect(showLinkNamed(page, 'Newest Release: Newbie')).toContainText('2024')
    await expect(showLinkNamed(page, 'Top Rated: Huge')).toBeVisible()
    await expect(showLinkNamed(page, 'Longest: Alpha')).toBeVisible()
    await expect(showLinkNamed(page, 'Most Watched: Newbie')).toHaveCount(0)
  })

  test('cards are links: click and Enter open the show', async ({ page }) => {
    await page.goto('/')
    // The URL changes before the lazy page commits (transition) — wait for the page title too,
    // or goBack() races the pending Show Detail render, which then steals focus from the card
    await expect(showLinkNamed(page, 'Top Rated: Huge')).toHaveAttribute('href', '/shows/4')
    await showLinkNamed(page, 'Top Rated: Huge').click()
    await expect(page).toHaveURL(/\/shows\/4$/)
    await expect(page).toHaveTitle(/^Huge · /)

    await page.goBack() // SPA history — no app reload / CSV re-fetch
    await expect(page).toHaveTitle(/^Dashboard · /)
    await showLinkNamed(page, 'Most Watched: Newbie').focus()
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(/\/shows\/5$/)
    await expect(page).toHaveTitle(/^Newbie · /)

    await page.goBack()
    await expect(page).toHaveTitle(/^Dashboard · /)
    // Not Started rows are links too
    const huge = showLinkNamed(
      page.locator('.ant-card', {
        has: page.locator('.ant-card-head-title', { hasText: 'Not Started' }),
      }),
      'Huge'
    )
    await expect(huge).toHaveAttribute('href', '/shows/4')
    await huge.focus()
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(/\/shows\/4$/)
    await expect(page).toHaveTitle(/^Huge · /)
  })
})

test('Not Started list: unknowns show "–", rated shows first, no N/A', async ({ page }) => {
  await page.goto('/')
  const card = page.locator('.ant-card', {
    has: page.locator('.ant-card-head-title', { hasText: 'Not Started' }),
  })
  await expect(card.locator(SHOW_LINK).first()).toContainText('Huge')
  const unknowny = showLinkNamed(card, 'Unknowny')
  await expect(unknowny).toContainText('–')
  await expect(unknowny).not.toContainText(/\b0(\.0)?\b/)
  await expect(content(page)).not.toContainText('N/A')
})

// TEST_CSV: Fraction (in progress) was last watched before its last episode aired; Newbie after;
// Alpha has no Last Watched date
test('Continue Watching marks a show with new episodes and counts them in the header', async ({
  page,
}) => {
  await page.goto('/')
  await expect(page.locator('#continue-new-count')).toHaveText('· 1 with new episodes')
  const fraction = showLinkNamed(content(page), 'Fraction').filter({ hasText: 'New episodes' })
  await expect(fraction).toHaveCount(1)
  await expect(fraction).toHaveAttribute('aria-label', /, new episodes$/)
  await expect(
    showLinkNamed(content(page), 'Newbie').filter({ hasText: 'New episodes' })
  ).toHaveCount(0)
})

test.describe('What should I watch?', () => {
  const dialog = (page: Page) => page.getByRole('dialog', { name: 'What should I watch?' })
  const suggestion = (page: Page) => page.locator('#picker-suggestion h4')
  const openPicker = async (page: Page) => {
    await page.goto('/')
    await page.locator('#open-watch-picker').click()
    await expect(dialog(page)).toBeVisible()
  }

  test('suggests a not-started or in-progress show; Pick again changes it', async ({ page }) => {
    await openPicker(page)
    const first = await suggestion(page).textContent()
    expect(['Alpha', 'Unknowny', 'Fraction', 'Huge', 'Newbie']).toContain(first) // never Finished (completed)
    await page.locator('#picker-again').click()
    await expect(suggestion(page)).not.toHaveText(first ?? '')
  })

  test('Continue + a genre → a matching in-progress show', async ({ page }) => {
    await openPicker(page)
    await page.locator('#picker-mode').getByText('Continue').click()
    await dialog(page).getByRole('button', { name: 'Sci-Fi & Fantasy' }).click()
    await expect(suggestion(page)).toHaveText('Alpha') // the only in-progress Sci-Fi & Fantasy show
    await expect(page.locator('#picker-again')).toBeDisabled()
  })

  test('time budget: 30m still suggests a show; not kept after closing', async ({ page }) => {
    await openPicker(page)
    const budget = page.locator('#picker-budget')
    const selected = budget.locator('.ant-segmented-item-selected')
    await expect(selected).toHaveText('Any time')
    await budget.getByText('30m').click()
    await expect(selected).toHaveText('30m')
    await expect(suggestion(page)).toHaveText(/\S/)
    await page.keyboard.press('Escape')
    await expect(dialog(page)).toBeHidden()
    await page.locator('#open-watch-picker').click()
    await expect(dialog(page)).toBeVisible()
    await expect(selected).toHaveText('Any time')
  })

  test('Open show closes the dialog and opens the show', async ({ page }) => {
    await openPicker(page)
    await page.locator('#picker-mode').getByText('Start new').click()
    const name = (await suggestion(page).textContent()) ?? ''
    await page.locator('#picker-open').click()
    await expect(dialog(page)).toBeHidden()
    await expect(page).toHaveURL(/\/shows\/\d+$/)
    await expect(content(page)).toContainText(name)
  })

  test('Escape closes it and focus returns to the button; shortcuts are off while open', async ({
    page,
  }) => {
    await openPicker(page)
    // antd moves focus into the dialog once its open animation ends; Escape is handled there
    await expect
      .poll(() => dialog(page).evaluate((d) => d.contains(document.activeElement)))
      .toBe(true)
    await page.keyboard.press('g')
    await page.keyboard.press('s')
    await expect(page).toHaveURL(/\/$/)
    await page.keyboard.press('Escape')
    await expect(dialog(page)).toBeHidden()
    await expect(page.locator('#open-watch-picker')).toBeFocused()
    await page.keyboard.press('g')
    await page.keyboard.press('s')
    await expect(page).toHaveURL(/\/shows$/) // back on once closed
  })

  test.describe('everything finished', () => {
    test.use({
      csv: csv(
        row({ id: 1, name: 'Done', episodesWatched: '30', totalEpisodes: '30' }),
        row({ id: 2, name: 'Also done', episodesWatched: '30', totalEpisodes: '30' })
      ),
    })

    test('says there is nothing to suggest', async ({ page }) => {
      await openPicker(page)
      await expect(dialog(page)).toContainText('Nothing left to start or continue')
      await expect(page.locator('#picker-suggestion')).toHaveCount(0)
    })
  })
})

test.describe('insights', () => {
  const insights = (page: Page) => page.locator('#insights')

  // TEST_CSV: every show with watch time is Drama; the 2020s hold the most (Fraction + Newbie = 58h)
  test('Dashboard states the genre share and the top decade; the genre links to Shows', async ({
    page,
  }) => {
    await page.goto('/')
    await expect(insights(page)).toContainText('Drama shows make up 100% of your watch time.')
    await expect(insights(page)).toContainText(
      'Shows from the 2020s hold the most watch time (58h).'
    )
    await insights(page).getByRole('link', { name: 'Shows in genre Drama' }).click()
    await expect(page).toHaveURL(/\/shows\?genre=Drama$/)
  })

  test('Statistics insights follow the scope (and their links keep it)', async ({ page }) => {
    await page.goto('/stats')
    await expect(insights(page)).toContainText('2020s')
    await page.goto('/stats?progress=completed') // Finished only: 2010, 450 min
    await expect(insights(page)).toContainText(
      'Shows from the 2010s hold the most watch time (8h).'
    )
    await insights(page).getByRole('link', { name: 'Shows first aired 2010–2019' }).click()
    await expect(page).toHaveURL(/\/shows\?progress=completed&years=2010-2019$/)
  })

  test.describe('a tiny library', () => {
    test.use({ csv: csv(row({ id: 1, name: 'Solo', runtimeWatched: '0', episodesWatched: '0' })) })

    test('no insight meets its minimum → no card', async ({ page }) => {
      await page.goto('/')
      await expect(page.locator('#open-watch-picker')).toBeVisible()
      await expect(insights(page)).toHaveCount(0)
    })
  })
})

test.describe('milestones', () => {
  const tile = (page: Page, id: string) => page.locator(`#milestone-${id}`)

  // TEST_CSV: 6 shows, 4,350 min (72.5 h → 72), 1 completed (Finished), 65 episodes, no explored genre
  test('earned badges and next steps for TEST_CSV', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('#milestones')).toBeVisible()

    // Completed: badge + next step
    await expect(tile(page, 'completed').locator('.milestone-badge')).toHaveText('1 completed')
    await expect(tile(page, 'completed').locator('.milestone-next')).toContainText(
      '1 / 5 completed'
    )
    await expect(tile(page, 'completed').getByRole('progressbar')).toHaveAttribute(
      'aria-valuenow',
      '20'
    )

    // Nothing earned yet: next step only
    for (const [id, next, pct] of [
      ['shows', '6 / 10 shows', '60'],
      ['hours', '72 / 100 hours', '72'],
      ['episodes', '65 / 100 episodes', '65'],
      ['genres', '0 / 1 genre explored', '0'],
    ] as const) {
      await expect(tile(page, id).locator('.milestone-badge')).toHaveCount(0)
      await expect(tile(page, id).locator('.milestone-next')).toContainText(next)
      await expect(tile(page, id).getByRole('progressbar')).toHaveAttribute('aria-valuenow', pct)
    }
    await expect(tile(page, 'hours').getByRole('progressbar')).toHaveAttribute(
      'aria-label',
      'Hours watched: 72 of 100 toward the next milestone'
    )
  })

  test('tiles wrap at 375px without sideways scroll', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 })
    await page.goto('/')
    const card = page.locator('#milestones')
    await expect(card).toBeVisible()
    const overflow = await card.evaluate((el) => ({
      card: el.scrollWidth - el.clientWidth,
      content: el.closest('main')?.scrollWidth ?? 0,
      view: window.innerWidth,
    }))
    expect(overflow.card).toBeLessThanOrEqual(0)
    expect(overflow.content).toBeLessThanOrEqual(overflow.view)
    // Every tile stays inside the card
    const cardBox = await stableBox(card)
    for (const id of ['shows', 'hours', 'completed', 'episodes', 'genres']) {
      const box = await stableBox(tile(page, id))
      expect(box.x).toBeGreaterThanOrEqual(cardBox.x)
      expect(box.x + box.width).toBeLessThanOrEqual(cardBox.x + cardBox.width + 0.5)
    }
  })
})

test.describe('customizable dashboard', () => {
  const section = (page: Page, id: string) => page.locator(`#dashboard-section-${id}`)
  const drawer = (page: Page) => page.getByRole('dialog', { name: 'Customize dashboard' })
  // Section ids in DOM order
  const order = (page: Page, options?: StableOptions) =>
    stableList(
      page.locator('[id^="dashboard-section-"]'),
      (els) => els.map((e) => e.id.replace('dashboard-section-', '')),
      options
    )
  const openCustomize = async (page: Page) => {
    await page.locator('#customize-dashboard').click()
    await expect(drawer(page)).toBeVisible()
  }
  // With TEST_CSV every section has content (3 in-progress shows, insights qualify) → table order,
  // except Favorites, which renders nothing without favorites (none are marked here)
  const defaultIds = DASHBOARD_SECTIONS.map((s) => s.id).filter(
    (id) => id !== 'favorites'
  ) as string[]

  test('hiding a section removes it and survives a reload', async ({ page }) => {
    await page.goto('/')
    await expect(section(page, 'recent')).toBeVisible()
    await openCustomize(page)
    await page.locator('#dash-section-recent').click()
    await expect(page.locator('#dash-section-recent')).toHaveAttribute('aria-checked', 'false')
    await expect(section(page, 'recent')).toHaveCount(0)

    const saved = await storedSettings(page)
    expect(saved?.dashboardLayout).toContainEqual({ id: 'recent', visible: false })

    await page.reload()
    await expect(page.locator('#milestones')).toBeVisible()
    await expect(section(page, 'recent')).toHaveCount(0)
  })

  test('moving Not Started up puts it above the tabs', async ({ page }) => {
    await page.goto('/')
    await expect(section(page, 'notStarted')).toBeVisible()
    let ids = await order(page)
    expect(ids.indexOf('tabs')).toBeLessThan(ids.indexOf('notStarted'))

    await openCustomize(page)
    await page.getByRole('button', { name: 'Move Not Started up' }).click()
    await expect
      .poll(async () => {
        ids = await order(page, { once: true })
        return ids.indexOf('notStarted') < ids.indexOf('tabs')
      })
      .toBe(true)
    // Still in the side column, under Insights
    expect(ids.indexOf('insights')).toBeLessThan(ids.indexOf('notStarted'))
  })

  test('keyboard only: open, toggle, move (focus stays on the button), close', async ({ page }) => {
    await page.goto('/')
    await page.locator('#customize-dashboard').focus()
    await page.keyboard.press('Enter')
    await expect(drawer(page)).toBeVisible()

    await page.locator('#dash-section-milestones').focus()
    await page.keyboard.press('Space')
    await expect(page.locator('#dash-section-milestones')).toHaveAttribute('aria-checked', 'false')
    await expect(page.locator('#milestones')).toHaveCount(0)

    const up = page.getByRole('button', { name: 'Move Recently Watched up' })
    await up.focus()
    await page.keyboard.press('Enter')
    await expect(up).toBeFocused()
    await page.keyboard.press('Enter')
    // Now first in its column: the up button is disabled, focus moved to its twin
    await expect(up).toBeDisabled()
    await expect(page.getByRole('button', { name: 'Move Recently Watched down' })).toBeFocused()
    const ids = await order(page)
    expect(ids.indexOf('recent')).toBeLessThan(ids.indexOf('highlights'))

    await page.keyboard.press('Escape')
    await expect(drawer(page)).toBeHidden()
  })

  test('Reset to default restores every section in its default order', async ({ page }) => {
    await seedSettings(page, {
      dashboardLayout: [...DASHBOARD_SECTIONS]
        .reverse()
        .map((s) => ({ id: s.id, visible: s.id !== 'explore' })),
    })
    await page.reload()
    await expect(section(page, 'explore')).toHaveCount(0)
    await openCustomize(page)
    await page.locator('#dash-layout-reset').click()
    await expect(section(page, 'explore')).toBeVisible()
    // Every section with something to show, in table order
    expect(await order(page)).toEqual(defaultIds)
  })

  test('every section hidden → message + Customize opens the panel', async ({ page }) => {
    await seedSettings(page, {
      dashboardLayout: DASHBOARD_SECTIONS.map((s) => ({ id: s.id, visible: false })),
    })
    await page.reload()
    const empty = page.locator('#dashboard-all-hidden')
    await expect(empty).toContainText('Every Dashboard section is hidden')
    await expect(page.locator('[id^="dashboard-section-"]')).toHaveCount(0)
    await empty.getByRole('button', { name: 'Customize' }).click()
    await expect(drawer(page)).toBeVisible()
  })

  for (const [name, value] of [
    ['not a list', { stats: false }],
    ['a string', 'stats'],
    ['unknown ids only', [{ id: 'constructor', visible: false }]],
  ] as const) {
    test(`corrupt saved layout (${name}) → default`, async ({ page }) => {
      await seedSettings(page, { dashboardLayout: value })
      await page.reload()
      await expect(section(page, 'explore')).toBeVisible()
      expect(await order(page)).toEqual(defaultIds)
    })
  }

  test('?reset restores the default layout', async ({ page }) => {
    await seedSettings(page, {
      dashboardLayout: DASHBOARD_SECTIONS.map((s) => ({ id: s.id, visible: s.id === 'stats' })),
    })
    await page.goto('/?reset')
    await expect(section(page, 'explore')).toBeVisible()
    expect(await order(page)).toEqual(defaultIds)
  })
})

test.describe('offline data error', () => {
  test.use({ allowConsoleErrors: /Failed to fetch|net::ERR_|Failed to load resource|CSV/ })

  test('"You\'re offline", then the data loads by itself when back online', async ({ page }) => {
    let held: import('@playwright/test').Route | undefined
    const hold = async (r: import('@playwright/test').Route) => {
      held = r
    }
    await page.route(CSV_GLOB, hold)
    await page.goto('/')
    await expect.poll(() => held != null).toBe(true)
    // navigator.onLine + the event, in the page: context.setOffline would also cut Vite's dev
    // websocket, and its client reloads the page when it reconnects
    const setOnline = (online: boolean) =>
      page.evaluate((on) => {
        Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => on })
        window.dispatchEvent(new Event(on ? 'online' : 'offline'))
      }, online)
    await setOnline(false)
    await held!.abort('internetdisconnected')
    const alert = content(page).locator('.ant-alert-error')
    await expect(alert).toContainText("You're offline")
    await expect(alert.getByRole('button', { name: 'Copy details' })).toHaveCount(0)

    await page.unroute(CSV_GLOB, hold) // the fixture serves TEST_CSV again
    await setOnline(true)
    await expect(page.getByText('Highlights')).toBeVisible()
    await expect(alert).toHaveCount(0)
  })
})
