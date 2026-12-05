import { readFile } from 'node:fs/promises'
import {
  test,
  expect,
  content,
  CSV_GLOB,
  disableFilePicker,
  pickOption,
  row,
  showCardOrder,
  showCards,
  type Page,
} from './fixtures'
import { csv } from '../src/utils/parseSeriesCsv.fixture'
import { parseSeriesCsv } from '../src/utils/parseSeriesCsv'

// 40 shows (Show 01 … Show 40), genres cycle Drama → Comedy → Crime: Drama 14 (two pages at 12),
// Crime 13. No posters (no network).
const pad = (n: number) => String(n).padStart(2, '0')
const GENRES = ['Drama', 'Comedy', 'Crime']
const SHOWS = Array.from({ length: 40 }, (_, i) => ({
  name: `Show ${pad(i + 1)}`,
  genre: GENRES[i % 3],
}))
test.use({
  csv: csv(...SHOWS.map((s, i) => row({ id: i + 1, name: s.name, genres: s.genre!, poster: '' }))),
})

// Clicks an export button and returns the download's file name and text
async function download(page: Page, buttonId: string): Promise<{ name: string; text: string }> {
  const [dl] = await Promise.all([
    page.waitForEvent('download'),
    page.locator(`#${buttonId}`).click(),
  ])
  const path = await dl.path()
  return { name: dl.suggestedFilename(), text: await readFile(path, 'utf-8') }
}

test('Shows: exports every filtered show across pages, in the displayed order, and re-imports', async ({
  page,
}) => {
  await page.goto('/shows?size=12')
  await pickOption(page, 'shows-genre-filter', 'Drama')
  await pickOption(page, 'shows-sort', 'Name')
  await expect(content(page)).toContainText('14 of 40 shows')
  await expect(showCards(page)).toHaveCount(12) // page 1 of 2
  // The sort change navigates in a transition: wait until it's applied before exporting
  await expect(page).toHaveURL(/[?&]sort=name(&|$)/)
  await expect(showCards(page).first()).toContainText('Show 01')

  const { name, text } = await download(page, 'shows-export')
  expect(name).toMatch(/^tv-shows-\d{4}-\d{2}-\d{2}\.csv$/)
  expect(text.startsWith('﻿TV ID,Name,')).toBe(true)

  const { rows, warnings } = parseSeriesCsv(text)
  expect(warnings).toEqual([])
  const expected = SHOWS.filter((s) => s.genre === 'Drama')
    .map((s) => s.name)
    .sort((a, b) => a.localeCompare(b))
  expect(rows.map((r) => r.name)).toEqual(expected)
  // The visible page is the start of the exported list
  const visible = await showCardOrder(page)
  expect(visible).toEqual(expected.slice(0, 12))

  // Serve the exported file as the dashboard's data: same shows, same order under the same sort
  await page.route(CSV_GLOB, (r) => r.fulfill({ status: 200, contentType: 'text/csv', body: text }))
  await page.goto('/shows?sort=name&size=12')
  // 14 shows replacing the cached 40 trips the shrink guard: confirm the replacement
  const notice = page.locator('#replace-confirm-notice')
  await expect(notice).toContainText('The new file has 14 shows instead of 40')
  await notice.getByRole('button', { name: 'Load it' }).click()
  await expect(content(page)).toContainText('14 of 14 shows')
  await expect(showCards(page)).toHaveCount(12)
  const reimported = await showCardOrder(page)
  expect(reimported).toEqual(expected.slice(0, 12))
})

test('Shows: Export CSV is disabled with no results', async ({ page }) => {
  await page.goto('/shows?q=zzzz')
  await expect(content(page)).toContainText('0 of 40 shows')
  await expect(page.locator('#shows-export')).toBeDisabled()
})

test('Statistics: scoped export names the scope and counts only its shows', async ({ page }) => {
  await page.goto('/stats?genre=Crime')
  await expect(page.locator('#stats-scope-summary')).toHaveText('Statistics for 13 of 40 shows')

  const { name, text } = await download(page, 'stats-export')
  expect(name).toMatch(/^tv-stats-\d{4}-\d{2}-\d{2}\.json$/)
  const json = JSON.parse(text)
  expect(json.scope.genres).toEqual(['Crime'])
  expect(json.summary.shows).toBe(13)
  expect(json.charts.genres).toEqual([{ name: 'Crime', value: 13 }])
  expect(new Date(json.exportedAt).toString()).not.toBe('Invalid Date')
})

test('Statistics: unscoped export covers the whole library', async ({ page }) => {
  await page.goto('/stats')
  const { text } = await download(page, 'stats-export')
  const json = JSON.parse(text)
  expect(json.scope).toBeNull()
  expect(json.summary.shows).toBe(40)
})

test('Shows: Export CSV with my notes adds the personal columns; the file opens as the same shows', async ({
  page,
}) => {
  await page.goto('/shows/1')
  await page.locator('#personal-favorite').click()
  await page.locator('#personal-notes').fill('=SUM(A1)')
  await page.goto('/shows?genre=Drama&sort=name')
  await expect(content(page)).toContainText('14 of 40 shows')

  await page.locator('#shows-export-more').click()
  const [dl] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('#shows-export-notes').click(),
  ])
  expect(dl.suggestedFilename()).toMatch(/^tv-shows-notes-\d{4}-\d{2}-\d{2}\.csv$/)
  const text = await readFile(await dl.path(), 'utf-8')
  const lines = text.split('\r\n')
  expect(lines[0]!.endsWith(',Favorite,My Rating,Dropped,Notes')).toBe(true)
  // Show 01 (id 1, Drama) is first by name: favorite, no rating, not dropped, guarded note
  expect(lines[1]!.endsWith(",yes,,,'=SUM(A1)")).toBe(true)

  // Opened through the Data panel it's the same 14 shows (the extra columns are ignored) — via the
  // file input, not Chromium's File System Access picker
  await disableFilePicker(page)
  await page.locator('#data-source').click()
  const chooser = page.waitForEvent('filechooser')
  await page.locator('#data-source-open').click()
  await (
    await chooser
  ).setFiles({ name: 'with-notes.csv', mimeType: 'text/csv', buffer: Buffer.from(text) })
  await expect(content(page)).toContainText('14 of 14 shows')
})
