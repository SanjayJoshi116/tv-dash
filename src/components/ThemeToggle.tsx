import { useDeferredValue, useMemo } from 'react'
import { Button, ColorPicker, Popover, Segmented, Select } from 'antd'
import { BgColorsOutlined } from '@ant-design/icons'
import { CUSTOM_THEME, THEMES, THEME_OPTIONS, isCustomBase, type CustomThemeSettings, type Theme, type ThemePreference } from '../themes'
import { themeForPreference } from '../customTheme'
import { useMediaQuery } from '../hooks/useMediaQuery'
import { useBreakpoints } from '../hooks/useBreakpoints'
import { useThemeSetting } from '../ThemeContext'
import { SPACING } from '../constants/layout'

// The built-in primaries as one-click presets (deduped: OLED Black shares Default Dark's)
const PRESETS = [{ label: 'Theme colors', colors: [...new Set(Object.values(THEMES).map(t => t.token.colorPrimary))] }]
// Decorative preview in a selector option: the theme's page background with four chart colors
function ThemeSwatch({ theme }: { theme: Theme }) {
  return (
    <span
      aria-hidden="true"
      className="theme-swatch"
      style={{ display: 'inline-flex', gap: 3, padding: '3px 5px', borderRadius: 4, background: theme.contentBg, border: `1px solid ${theme.borderColor}`, flexShrink: 0 }}
    >
      {theme.chartColors.slice(0, 4).map((c, i) => (
        <span key={i} style={{ width: 8, height: 8, borderRadius: '50%', background: c }} />
      ))}
    </span>
  )
}

const BASE_OPTIONS = [{ label: 'Dark', value: 'dark' }, { label: 'Light', value: 'light' }]

// Theme preference ('System', a theme name or 'Custom') — reads/sets it via context, like
// useTheme(). Custom shows an accent picker + Dark / Light base switch; every change goes through
// setCustom (applies live, saves debounced) — the same path for drags, hex input and presets.
export function ThemeToggle() {
  const { preference, setPreference, custom, setCustom } = useThemeSetting()
  // Below md the header has no room for picker + switch + select inline (~300px at 320px wide):
  // the Custom controls move into a "Customize" popover
  const compact = !useBreakpoints().md
  const withAccent = (hex: string): CustomThemeSettings => ({ ...custom, accent: hex.toLowerCase() })
  // Option previews: System → what it resolves to now, Custom → the current custom theme
  const prefersDark = useMediaQuery('(prefers-color-scheme: dark)')
  // Deferred like AppThemeProvider's: a picker drag (a value per pointer move) doesn't rebuild the
  // Custom preview every frame
  const deferredCustom = useDeferredValue(custom)
  const previews = useMemo(
    () => new Map(THEME_OPTIONS.map(o => [o, themeForPreference(o, prefersDark, deferredCustom)])),
    [prefersDark, deferredCustom]
  )

  const customControls = (
    <>
      {/* Own trigger: a real, focusable button carrying the id / label (ColorPicker takes neither) */}
      <ColorPicker
        size="small"
        format="hex"
        disabledAlpha
        disabledFormat
        presets={PRESETS}
        value={custom.accent}
        onChange={c => setCustom(withAccent(c.toHexString()))}
      >
        <Button
          id="theme-accent"
          size="small"
          aria-label={`Accent color ${custom.accent}`}
          icon={<span style={{ display: 'block', width: 14, height: 14, borderRadius: 3, background: custom.accent }} />}
        />
      </ColorPicker>
      <Segmented
        id="theme-base"
        name="theme-base"
        aria-label="Custom theme base"
        size="small"
        options={BASE_OPTIONS}
        value={custom.base}
        onChange={v => { if (isCustomBase(v)) setCustom({ ...custom, base: v }) }}
      />
    </>
  )

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: SPACING.sm, flexShrink: 0 }}>
      {preference === CUSTOM_THEME && (compact ? (
        <Popover
          trigger="click"
          placement="bottomRight"
          title="Custom theme"
          content={<div style={{ display: 'flex', alignItems: 'center', gap: SPACING.sm }}>{customControls}</div>}
        >
          <Button id="theme-customize" size="small" aria-label="Customize theme" icon={<BgColorsOutlined />} />
        </Popover>
      ) : customControls)}
      <Select
        id="theme-select"
        aria-label="Theme"
        value={preference}
        onChange={setPreference}
        options={THEME_OPTIONS.map(n => ({ label: n, value: n }))}
        // The selected value shows the plain name; the dropdown adds each theme's swatch
        optionRender={option => (
          <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: SPACING.sm }}>
            <span>{option.label}</span>
            <ThemeSwatch theme={previews.get(option.value as ThemePreference)!} />
          </span>
        )}
        popupMatchSelectWidth={false}
        style={{ width: compact ? 136 : 160 }}
        size="small"
      />
    </div>
  )
}
