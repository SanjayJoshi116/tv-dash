import {
  test,
  expect,
  showCards,
  showLinkNamed,
  row,
  controlVisibility,
  disableFilePicker,
  setVisibility,
  type Page,
} from './fixtures'
import { csv } from '../src/utils/parseSeriesCsv.fixture'

// Following an opened local file (File System Access API). Playwright can't drive the native
// picker, so `window.showOpenFilePicker` is stubbed with a fake handle whose file the test swaps
// (`window.__file.set(text)`) and whose permission it scripts (`window.__file.permission`).
const TWO = csv(
  row({ id: 501, name: 'Local One', poster: '' }),
  row({ id: 502, name: 'Local Two', poster: '' })
)
const THREE = csv(
  row({ id: 501, name: 'Local One', poster: '' }),
  row({ id: 502, name: 'Local Two', poster: '' }),
  row({ id: 503, name: 'Local Three', poster: '' })
)

test.beforeEach(async ({ page }) => {
  await controlVisibility(page)
  await page.addInitScript((initial) => {
    let text = initial
    let lastModified = 1
    const state = { permission: 'granted', request: 'granted' }
    const handle = {
      kind: 'file',
      name: 'mine.csv',
      getFile: async () => new File([text], 'mine.csv', { type: 'text/csv', lastModified }),
      queryPermission: async () => state.permission,
      requestPermission: async () => state.request,
    }
    const w = window as unknown as Record<string, unknown>
    w.showOpenFilePicker = async () => [handle]
    w.__file = Object.assign(state, {
      set: (t: string) => {
        text = t
        lastModified++
      },
    })
  }, TWO)
})

const setFile = (page: Page, text: string) =>
  page.evaluate(
    (t) => (window as unknown as { __file: { set: (t: string) => void } }).__file.set(t),
    text
  )

async function openFollowed(page: Page) {
  await page.goto('/shows?sort=name')
  await expect(showCards(page)).toHaveCount(6)
  await page.locator('#data-source').click()
  await page.locator('#data-source-open').click()
  await expect(showCards(page)).toHaveCount(2)
}

test('a followed file is re-read on tab return when it changed; URL kept', async ({ page }) => {
  await openFollowed(page)
  await page.locator('#data-source').click()
  await expect(page.locator('#data-source-follow')).toHaveText('Updates when the file changes')
  await page.keyboard.press('Escape')

  // Unchanged → no update message
  await setVisibility(page, 'hidden')
  await setVisibility(page, 'visible')
  await expect(page.getByText(/Updated from mine\.csv/)).toHaveCount(0)

  await setVisibility(page, 'hidden')
  await setFile(page, THREE)
  await setVisibility(page, 'visible')
  await expect(showLinkNamed(page, 'Local Three')).toBeVisible()
  await expect(page.getByText('Updated from mine.csv · 1 show added')).toBeVisible()
  await expect(page).toHaveURL(/\/shows\?sort=name$/)
})

// After a reload the browser asks again; a stubbed handle can't be stored in IndexedDB (it holds
// functions), so this runs within one page: permission withdrawn → Reconnect → re-read.
// (The remembered-handle boot path is covered by src/data/tvDataStore.test.ts.)
test('permission withdrawn: the copy stays, Reconnect asks again, then the current file is read', async ({
  page,
}) => {
  await openFollowed(page)
  await page.evaluate(() => {
    ;(window as unknown as { __file: { permission: string } }).__file.permission = 'prompt'
  })
  await setVisibility(page, 'hidden')
  await setFile(page, THREE)
  await setVisibility(page, 'visible')
  await page.locator('#data-source').click()
  await expect(page.locator('#data-source-follow')).toHaveText(
    'Showing the saved copy — reconnect to follow the file'
  )
  await expect(showCards(page)).toHaveCount(2)

  await page.evaluate(() => {
    ;(window as unknown as { __file: { request: string } }).__file.request = 'denied'
  })
  await page.locator('#data-source-reconnect').click()
  await expect(page.getByText("Couldn't read mine.csv: permission was not granted")).toBeVisible()
  await expect(showCards(page)).toHaveCount(2)

  await page.evaluate(() => {
    const f = (window as unknown as { __file: { request: string; permission: string } }).__file
    f.request = 'granted'
    f.permission = 'granted'
  })
  await page.locator('#data-source-reconnect').click()
  await expect(showLinkNamed(page, 'Local Three')).toBeVisible()
})

test('without the picker (other browsers) a file is a copy', async ({ page }) => {
  await disableFilePicker(page)
  await page.goto('/shows')
  await page.locator('#data-source').click()
  const chooser = page.waitForEvent('filechooser')
  await page.locator('#data-source-open').click()
  await (
    await chooser
  ).setFiles({ name: 'mine.csv', mimeType: 'text/csv', buffer: Buffer.from(TWO) })
  await expect(showCards(page)).toHaveCount(2)
  await page.locator('#data-source').click()
  await expect(page.locator('#data-source-follow')).toHaveText('Copy — use Open again to update')
})

// Live follow (FileSystemObserver): stubbed with a fake whose callback the test fires, since the
// fake handle above isn't a real file the browser could watch
test('where the browser can watch files, a change shows up without a tab switch', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const callbacks: (() => void)[] = []
    class FakeObserver {
      private cb: (records: { type: string }[]) => void
      constructor(cb: (records: { type: string }[]) => void) {
        this.cb = cb
      }
      async observe() {
        callbacks.push(() => this.cb([{ type: 'modified' }]))
      }
      disconnect() {
        callbacks.length = 0
      }
    }
    const w = window as unknown as Record<string, unknown>
    w.FileSystemObserver = FakeObserver
    w.__observer = { fire: () => callbacks.forEach((c) => c()), count: () => callbacks.length }
  })
  await openFollowed(page)
  await expect
    .poll(() =>
      page.evaluate(() =>
        (window as unknown as { __observer: { count: () => number } }).__observer.count()
      )
    )
    .toBe(1)
  await setFile(page, THREE)
  await page.evaluate(() =>
    (window as unknown as { __observer: { fire: () => void } }).__observer.fire()
  )
  await expect(showLinkNamed(page, 'Local Three')).toBeVisible()
  await expect(page.getByText('Updated from mine.csv · 1 show added')).toBeVisible()

  // Back to the site's data: no longer watched
  await page.locator('#data-source').click()
  await page.getByRole('button', { name: "Use the site's data" }).click()
  await expect(showCards(page)).toHaveCount(6)
  await expect
    .poll(() =>
      page.evaluate(() =>
        (window as unknown as { __observer: { count: () => number } }).__observer.count()
      )
    )
    .toBe(0)
})
