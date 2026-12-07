// @vitest-environment jsdom
// Runs the generated boot script (the exact string vite injects) against sample URLs / storage,
// so its inline resolution can't drift from readThemeOverride / parseCustomTheme / System.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { BOOT_SETTINGS_VERSION, BOOT_THEME_COLOR, themeBootScript } from './themeBootScript'
import { CUSTOM_BASES, SYSTEM_THEME, THEMES, THEME_OPTIONS, resolveThemeName } from './themes'
import { CUSTOM_THEME, type ThemeName } from './types/theme'
import { SETTINGS_KEY, SETTINGS_VERSION, migrateStored } from './utils/settings'
import { readSettingFrom } from './utils/settingsSchema'
import { stubMatchMedia } from './hooks/matchMedia.fixture'

const CODE = themeBootScript()

function run(search: string, settings?: unknown, prefersDark = false, moreContrast = false) {
  window.history.replaceState(null, '', `/${search}`)
  if (settings !== undefined)
    localStorage.setItem(
      SETTINGS_KEY,
      typeof settings === 'string' ? settings : JSON.stringify(settings)
    )
  stubMatchMedia(prefersDark, { moreContrast })
  new Function(CODE)()
}

function expectPainted(name: ThemeName) {
  const probe = document.createElement('div').style
  probe.backgroundColor = THEMES[name].contentBg
  const root = document.documentElement.style
  expect(root.colorScheme).toBe(THEMES[name].isDark ? 'dark' : 'light')
  expect(root.backgroundColor).toBe(probe.backgroundColor)
  expect(document.querySelector('meta[name="theme-color"]')?.getAttribute('content')).toBe(
    THEMES[name].headerBg
  )
}

beforeEach(() => {
  const meta = document.createElement('meta')
  meta.name = 'theme-color'
  meta.content = BOOT_THEME_COLOR
  document.head.append(meta)
})

afterEach(() => {
  document.head.innerHTML = ''
  document.documentElement.removeAttribute('style')
  localStorage.clear()
  window.history.replaceState(null, '', '/')
  vi.unstubAllGlobals()
})

describe('theme boot script', () => {
  it('no URL, nothing saved → System (OS light / dark)', () => {
    run('', undefined, false)
    expectPainted('Default Light')
    run('', undefined, true)
    expectPainted('Default Dark')
  })

  it('saved theme', () => {
    run('', { themeName: 'Nord' })
    expectPainted('Nord')
  })

  it.each([
    ['?theme=Dracula', 'Dracula'],
    ['?theme=default%20light', 'Default Light'],
    ['?theme=Default+Light', 'Default Light'],
    ['?foo=1&theme=%20solarized%20light%20', 'Solarized Light'],
    ['?theme=Dracula&theme=Nord', 'Dracula'],
  ] as const)('URL override %s → %s, over a saved Default Dark', (search, expected) => {
    run(search, { themeName: 'Default Dark' }, true)
    expectPainted(expected)
  })

  it.each(['?theme=Nope', '?theme=', '?theme=constructor'])(
    'invalid override %s → saved theme',
    (search) => {
      run(search, { themeName: 'Dracula' })
      expectPainted('Dracula')
    }
  )

  it('System with OS more contrast → High Contrast (dark or light OS); a named theme ignores it', () => {
    run('', { themeName: 'System' }, false, true)
    expectPainted('High Contrast')
    run('', undefined, true, true)
    expectPainted('High Contrast')
    run('', { themeName: 'Dracula' }, false, true)
    expectPainted('Dracula')
    run('', { themeName: 'Custom', customTheme: { base: 'light' } }, false, true)
    expectPainted('Default Light')
  })

  it('?theme=System overrides a saved theme with the OS scheme', () => {
    run('?theme=System', { themeName: 'Dracula' }, false)
    expectPainted('Default Light')
  })

  it('Custom (saved or via URL) paints its saved base; invalid base → dark', () => {
    run('', { themeName: 'Custom', customTheme: { accent: '#e11d48', base: 'light' } }, true)
    expectPainted('Default Light')
    run('?theme=custom', { themeName: 'Dracula', customTheme: { base: 'light' } }, true)
    expectPainted('Default Light')
    run('', { themeName: 'Custom', customTheme: { base: 'nope' } }, false)
    expectPainted('Default Dark')
  })

  it('?reset ignores the saved theme but still honors an override', () => {
    run('?reset', { themeName: 'Dracula' }, false)
    expectPainted('Default Light')
    run('?reset&theme=Nord', { themeName: 'Dracula' }, false)
    expectPainted('Nord')
  })

  it('corrupt storage still allows an override', () => {
    run('?theme=Nord', '{not json')
    expectPainted('Nord')
    run('', '{not json', true)
    expectPainted('Default Dark')
  })

  it('never writes storage', () => {
    run('?theme=Dracula', { themeName: 'Default Light' })
    expect(JSON.parse(localStorage.getItem(SETTINGS_KEY)!)).toEqual({ themeName: 'Default Light' })
  })
})

// First paint vs the app (v0.4.121): the boot script reads the stored JSON raw, the app reads it
// migrated. Every theme sample at every stored version must paint what the app would resolve.
describe('theme boot script vs settings migrations', () => {
  type Settings = Record<string, unknown>
  type Migration = (settings: Settings) => Settings

  // The app's choice of painted theme: migrated settings → validated preference → base theme
  function appTheme(
    stored: Settings,
    prefersDark: boolean,
    moreContrast: boolean,
    migrations?: readonly Migration[]
  ): ThemeName {
    const { settings } = migrateStored(stored, migrations)
    const pref = readSettingFrom(settings, 'themeName')
    if (pref === SYSTEM_THEME)
      return resolveThemeName(SYSTEM_THEME, { dark: prefersDark, moreContrast })
    if (pref === CUSTOM_THEME) return CUSTOM_BASES[readSettingFrom(settings, 'customTheme').base]
    return pref
  }

  // The theme the boot script paints, found by background + theme-color (contentBg alone isn't unique:
  // OLED Black and High Contrast share #000000)
  function bootTheme(stored: Settings, prefersDark: boolean, moreContrast: boolean): ThemeName {
    document.documentElement.removeAttribute('style')
    localStorage.clear()
    run('', stored, prefersDark, moreContrast)
    const probe = (name: ThemeName) => {
      const style = document.createElement('div').style
      style.backgroundColor = THEMES[name].contentBg
      return style.backgroundColor
    }
    const bg = document.documentElement.style.backgroundColor
    const header = document.querySelector('meta[name="theme-color"]')?.getAttribute('content')
    const hits = (Object.keys(THEMES) as ThemeName[]).filter(
      (name) => probe(name) === bg && THEMES[name].headerBg === header
    )
    if (hits.length !== 1)
      throw new Error(`painted ${bg} / ${header} matches ${hits.length} themes`)
    return hits[0]!
  }

  const SAMPLES: Settings[] = [
    {},
    ...THEME_OPTIONS.map((themeName) => ({ themeName })),
    { themeName: CUSTOM_THEME, customTheme: { base: 'light', accent: '#123456' } },
    { themeName: CUSTOM_THEME, customTheme: { base: 'dark' } },
    { themeName: CUSTOM_THEME, customTheme: 'garbage' },
    { themeName: 'No Such Theme' },
    { themeName: 42 },
  ]

  const mismatches = (migrations?: readonly Migration[]) => {
    const out: string[] = []
    const versions = Array.from(
      { length: (migrations?.length ?? SETTINGS_VERSION) + 1 },
      (_, v) => v
    )
    for (const sample of SAMPLES) {
      for (const v of versions) {
        // All four dark × more-contrast combinations
        for (const prefersDark of [false, true]) {
          for (const moreContrast of [false, true]) {
            const stored = { ...sample, v }
            const app = appTheme(stored, prefersDark, moreContrast, migrations)
            const boot = bootTheme(stored, prefersDark, moreContrast)
            if (app !== boot)
              out.push(
                `${JSON.stringify(stored)} dark=${prefersDark} contrast=${moreContrast}: app ${app}, boot ${boot}`
              )
          }
        }
      }
    }
    return out
  }

  it('the boot script was checked against the current settings version', () => {
    expect(
      BOOT_SETTINGS_VERSION,
      'settings version bumped — check that themeBootScript reads the migrated theme keys, then update BOOT_SETTINGS_VERSION'
    ).toBe(SETTINGS_VERSION)
  })

  it('every theme sample at every stored version paints what the app resolves', () => {
    expect(mismatches()).toEqual([])
  })

  it('a migration that renames themeName is caught', () => {
    const rename: Migration = ({ themeName, ...rest }) => ({ ...rest, theme: themeName })
    expect(mismatches([(settings) => settings, rename]).length).toBeGreaterThan(0)
  })
})
