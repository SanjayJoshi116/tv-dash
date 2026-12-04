import {
  createContext,
  useCallback,
  useContext,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { ConfigProvider } from 'antd'
import type { CustomThemeSettings, ThemePreference } from './themes'
import type { Theme } from './types/theme'
import { DEFAULT_THEME_NAME, THEMES, readThemeOverride } from './themes'
import { themeForPreference } from './customTheme'
import { antdThemeConfig } from './antdTheme'
import { readSetting, subscribeSetting, writeSetting } from './utils/settingsSchema'
import { useMediaQuery } from './hooks/useMediaQuery'
import { usePrefersReducedMotion } from './hooks/usePrefersReducedMotion'
import { useDebouncedSave } from './hooks/useDebouncedSave'
import { TIMING } from './constants/motion'

// Two contexts: the resolved Theme (colors — what nearly every caller wants) and the
// preference setting (ThemeToggle, GlobalShortcuts). useTheme() keeps its non-null default.
const ThemeCtx = createContext<Theme>(THEMES[DEFAULT_THEME_NAME])

// `custom`: the Custom theme's accent + base (kept while another theme is selected). setCustom
// applies it and saves it (debounced), whatever the input — picker drag, hex input, preset, base.
type ThemeSetting = {
  preference: ThemePreference
  setPreference: (pref: ThemePreference) => void
  custom: CustomThemeSettings
  setCustom: (custom: CustomThemeSettings) => void
}

const ThemeSettingCtx = createContext<ThemeSetting | null>(null)

export const useTheme = () => useContext(ThemeCtx)

export function useThemeSetting(): ThemeSetting {
  const ctx = useContext(ThemeSettingCtx)
  if (!ctx) throw new Error('useThemeSetting must be used inside <AppThemeProvider>')
  return ctx
}

// Saved theme preference ('System' or a theme name); missing / invalid → 'System'
const loadThemePreference = () => readSetting('themeName')
// Saved Custom accent + base; field-by-field fallback (parseCustomTheme)
const loadCustomTheme = () => readSetting('customTheme')

// Owns the theme: preference state + persistence, System → OS color scheme resolution,
// document color-scheme / background sync, and antd's ConfigProvider theme.
export function AppThemeProvider({ children }: { children: ReactNode }) {
  // `?theme=<option>` (read once, at mount) wins over the saved preference for this visit and is
  // never saved: only setPreference saves, and nothing saves on mount. fromUrl stays set until
  // the user picks a theme (selector / `t`), so in-app navigation keeps the override and other
  // tabs' theme changes don't replace it.
  const [urlOverride] = useState(() => readThemeOverride(window.location.search))
  const [preference, setPreferenceState] = useState(() => urlOverride ?? loadThemePreference())
  const fromUrl = useRef(urlOverride !== null)
  const [custom, setCustomState] = useState(loadCustomTheme)
  // A picker drag sets `custom` every frame; rebuilding the Theme (antd tokens, every useTheme()
  // consumer, the charts) from the deferred value lets React skip intermediate frames. The
  // setting context (picker swatch) still gets every value.
  const deferredCustom = useDeferredValue(custom)
  const prefersDark = useMediaQuery('(prefers-color-scheme: dark)')
  const reducedMotion = usePrefersReducedMotion()

  const theme = useMemo(
    () => themeForPreference(preference, prefersDark, deferredCustom),
    [deferredCustom, preference, prefersDark]
  )

  // Native controls (Content's scrollbar, autofill) + overscroll match the theme. The boot
  // script (vite.config.ts) sets the same three values before the bundle loads.
  useEffect(() => {
    const root = document.documentElement.style
    root.colorScheme = theme.isDark ? 'dark' : 'light'
    root.backgroundColor = theme.contentBg
    // Browser / installed-app chrome — the meta is emitted by the boot plugin (vite.config.ts)
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme.headerBg)
  }, [theme])

  // Debounced like ShowsPage's filters (useDebouncedSave: the latest value saved after the delay,
  // flushed on unmount and pagehide). Synced values from other tabs use setCustomState — never re-saved.
  const customSave = useDebouncedSave<CustomThemeSettings>(
    (next) => writeSetting('customTheme', next),
    TIMING.customThemeSave
  )
  const setCustom = useCallback(
    (next: CustomThemeSettings) => {
      setCustomState(next)
      customSave.schedule(next)
    },
    [customSave]
  )

  // Theme changed in another tab: apply it (not re-saved — storage already holds it). No saved
  // theme (a reset) → System (the schema default); an invalid value isn't delivered (strict parser),
  // keeping the current theme. setState runs in the storage callback, not in the effect body, and
  // React skips the re-render when the value is unchanged.
  useEffect(
    () =>
      subscribeSetting('themeName', ({ value }) => {
        if (!fromUrl.current) setPreferenceState(value) // a URL override stays until the user picks a theme here
      }),
    []
  )

  // The Custom accent / base follow too (missing → defaults; parseCustomTheme never fails) — not
  // while this tab's own accent change is still waiting to be saved: our pending save is about to win
  useEffect(
    () =>
      subscribeSetting('customTheme', ({ value: next }) => {
        if (customSave.isPending()) return
        setCustomState((prev) =>
          next.accent === prev.accent && next.base === prev.base ? prev : next
        )
      }),
    [customSave]
  )

  const setPreference = useCallback((pref: ThemePreference) => {
    fromUrl.current = false // a chosen theme ends the URL override
    setPreferenceState(pref)
    writeSetting('themeName', pref)
  }, [])

  const setting = useMemo(
    () => ({ preference, setPreference, custom, setCustom }),
    [preference, setPreference, custom, setCustom]
  )

  // Algorithm, readable primary-button text, motion (see antdTheme.ts)
  const configTheme = useMemo(() => antdThemeConfig(theme, reducedMotion), [theme, reducedMotion])

  return (
    <ThemeSettingCtx.Provider value={setting}>
      <ThemeCtx.Provider value={theme}>
        <ConfigProvider theme={configTheme}>{children}</ConfigProvider>
      </ThemeCtx.Provider>
    </ThemeSettingCtx.Provider>
  )
}
