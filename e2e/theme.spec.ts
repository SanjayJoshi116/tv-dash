import {
  test,
  expect,
  content,
  expectDocTheme,
  expectThemePainted,
  holdRoute,
  markNoReload,
  pickTheme,
  rgb,
  saveTheme,
  selectedTheme,
  selectOptions,
  sidebarItem,
  stillNoReload,
  themeSelect,
} from './fixtures'
import { THEMES } from '../src/themes'
import { SETTINGS_KEY } from '../src/utils/settings'
import { contrast } from '../src/utils/contrast.fixture'

// contentBg as the computed rgb() string
const BG = {
  dark: rgb(THEMES['Default Dark'].contentBg),
  light: rgb(THEMES['Default Light'].contentBg),
  dracula: rgb(THEMES['Dracula'].contentBg),
  highContrast: rgb(THEMES['High Contrast'].contentBg),
}

test('dev server serves index.html with the theme boot script', async ({ request }) => {
  const html = await (await request.get('/')).text()
  expect(html).toContain(SETTINGS_KEY)
  expect(html.indexOf(SETTINGS_KEY)).toBeLessThan(html.indexOf('/src/main.tsx'))
  // after <meta charset> — browsers only look for it in the first 1024 bytes
  expect(html.indexOf('charset')).toBeLessThan(html.indexOf(SETTINGS_KEY))
})

test.describe('System theme follows the OS', () => {
  test('light OS, nothing saved → Default Light', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' })
    await page.goto('/')
    await expect(selectedTheme(page)).toHaveText('System')
    await expectDocTheme(page, 'light', BG.light)
    await expect(content(page)).toHaveCSS('background-color', BG.light)
  })

  test('dark OS, nothing saved → Default Dark', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' })
    await page.goto('/')
    await expect(selectedTheme(page)).toHaveText('System')
    await expectDocTheme(page, 'dark', BG.dark)
    await expect(content(page)).toHaveCSS('background-color', BG.dark)
  })

  test('OS switch is followed live while System is selected', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' })
    await page.goto('/')
    await expectDocTheme(page, 'light', BG.light)
    await markNoReload(page)
    await page.emulateMedia({ colorScheme: 'dark' })
    await expectDocTheme(page, 'dark', BG.dark)
    await expect(content(page)).toHaveCSS('background-color', BG.dark)
    await page.emulateMedia({ colorScheme: 'light' })
    await expectDocTheme(page, 'light', BG.light)
    expect(await stillNoReload(page)).toBe(true)
  })

  test('saved Dracula ignores OS switches', async ({ page }) => {
    await saveTheme(page, 'Dracula')
    await page.emulateMedia({ colorScheme: 'light' })
    await page.goto('/')
    await expect(selectedTheme(page)).toHaveText('Dracula')
    await expectDocTheme(page, 'dark', BG.dracula)
    await page.emulateMedia({ colorScheme: 'dark' })
    await page.emulateMedia({ colorScheme: 'light' })
    await expectDocTheme(page, 'dark', BG.dracula)
    await expect(content(page)).toHaveCSS('background-color', BG.dracula)
  })

  test('corrupt saved value → System', async ({ page }) => {
    await saveTheme(page, 'constructor')
    await page.emulateMedia({ colorScheme: 'light' })
    await page.goto('/')
    await expect(selectedTheme(page)).toHaveText('System')
    await expectDocTheme(page, 'light', BG.light)
  })
})

test.describe('System and the OS more-contrast preference', () => {
  test('more contrast → High Contrast, live and back; the option names it', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light', contrast: 'more' })
    await page.goto('/')
    await expect(selectedTheme(page)).toHaveText('System')
    await expectDocTheme(page, 'dark', BG.highContrast)
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute(
      'content',
      THEMES['High Contrast'].headerBg
    )
    await markNoReload(page)
    await page.emulateMedia({ colorScheme: 'light', contrast: 'no-preference' })
    await expectDocTheme(page, 'light', BG.light)
    await page.emulateMedia({ colorScheme: 'light', contrast: 'more' })
    await expectDocTheme(page, 'dark', BG.highContrast)
    expect(await stillNoReload(page)).toBe(true)
    await themeSelect(page).click()
    await expect(selectOptions(page, 'System (High Contrast)')).toHaveCount(1)
  })

  test('first paint: System with more contrast is High Contrast before the bundle runs', async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: 'light', contrast: 'more' })
    const release = await holdRoute(page, '**/src/main.tsx')
    await page.goto('/', { waitUntil: 'commit' })
    await expectDocTheme(page, 'dark', BG.highContrast)
    await expect(page.locator('#root')).toBeEmpty()
    release()
    await expectDocTheme(page, 'dark', BG.highContrast)
  })

  test('a named theme ignores it', async ({ page }) => {
    await saveTheme(page, 'Dracula')
    await page.emulateMedia({ colorScheme: 'light', contrast: 'more' })
    await page.goto('/')
    await expect(selectedTheme(page)).toHaveText('Dracula')
    await expectDocTheme(page, 'dark', BG.dracula)
  })
})

test('first paint with ?reset ignores the saved theme (System from the start)', async ({
  page,
}) => {
  await saveTheme(page, 'Dracula')
  await page.emulateMedia({ colorScheme: 'light' })
  const release = await holdRoute(page, '**/src/main.tsx')
  await page.goto('/?reset', { waitUntil: 'commit' })
  await expectDocTheme(page, 'light', BG.light) // not Dracula's dark, even before the bundle
  await expect(page.locator('#root')).toBeEmpty()
  release()
  await expect(selectedTheme(page)).toHaveText('System')
})

test('first paint: saved Default Light applies before the app bundle runs', async ({ page }) => {
  await saveTheme(page, 'Default Light')
  await page.emulateMedia({ colorScheme: 'dark' }) // OS disagrees — the saved theme must win
  const release = await holdRoute(page, '**/src/main.tsx')
  await page.goto('/', { waitUntil: 'commit' })
  await expectDocTheme(page, 'light', BG.light)
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute(
    'content',
    THEMES['Default Light'].headerBg
  )
  await expect(page.locator('#root')).toBeEmpty() // app has not mounted yet
  release()
  await expect(selectedTheme(page)).toHaveText('Default Light')
  await expectDocTheme(page, 'light', BG.light)
})

test('selector lists System first, Custom last; a chosen theme persists across reload', async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto('/')
  await themeSelect(page).click()
  const options = page.locator('.ant-select-item-option')
  await expect(options).toHaveText(['System', ...Object.keys(THEMES), 'Custom'])
  await options.filter({ hasText: 'Default Light' }).click()
  await expectDocTheme(page, 'light', BG.light)
  await page.reload()
  await expect(selectedTheme(page)).toHaveText('Default Light')
  await expectDocTheme(page, 'light', BG.light)
})

// Added built-in themes: pick each in the selector, open Statistics (charts render without console
// errors — the fixture fails on any), document background = the theme's contentBg
for (const name of ['High Contrast', 'OLED Black', 'Nord', 'Solarized Light'] as const) {
  test(`${name}: selectable, renders Statistics, persists`, async ({ page }) => {
    await page.goto('/stats')
    await pickTheme(page, name)
    await expect(page.getByRole('tab', { name: 'Overview' })).toBeVisible()
    await expectThemePainted(page, name)
    await page.reload()
    await expect(selectedTheme(page)).toHaveText(name)
    await expectThemePainted(page, name)
  })
}

test('the theme selector previews each theme: its background with its chart colors', async ({
  page,
}) => {
  await page.goto('/')
  await themeSelect(page).click()
  const options = page.locator('.ant-select-dropdown:visible .ant-select-item-option')
  for (const name of Object.keys(THEMES) as (keyof typeof THEMES)[]) {
    const swatch = options.filter({ hasText: name }).locator('.theme-swatch')
    await expect(swatch).toHaveCSS('background-color', rgb(THEMES[name].contentBg))
    await expect(swatch.locator('span')).toHaveCount(4)
    await expect(swatch).toHaveAttribute('aria-hidden', 'true')
  }
  await expect(options.filter({ hasText: 'System' }).locator('.theme-swatch')).toHaveCount(1)
  await expect(options.filter({ hasText: 'Custom' }).locator('.theme-swatch')).toHaveCount(1)
})

// A dark theme whose primary-button text is black: antd's dark Menu drew the sidebar items in that
// black on the dark Sider until antdThemeConfig set the Menu's own item colors (every theme: the
// contract in themes.test.ts; this checks the config reaches the rendered sidebar)
test.describe('High Contrast sidebar', () => {
  test.use({ theme: 'High Contrast' })
  test('unselected items are readable, idle and hovered', async ({ page }) => {
    await page.goto('/')
    const item = sidebarItem(page, 'Statistics')
    await expect(item).toBeVisible()
    const siderBg = rgb(THEMES['High Contrast'].headerBg)
    const textContrast = async () =>
      contrast(await item.evaluate((el) => getComputedStyle(el).color), siderBg)
    expect(await textContrast()).toBeGreaterThanOrEqual(4.5)
    await item.hover()
    await expect.poll(textContrast).toBeGreaterThanOrEqual(4.5)
  })
})
