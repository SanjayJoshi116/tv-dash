import { useDeferredValue, useMemo } from 'react'
import { Button, ColorPicker, Popover, Segmented, Select, Typography } from 'antd'
import { BgColorsOutlined } from '@ant-design/icons'
import {
  SYSTEM_THEME,
  THEMES,
  THEME_OPTIONS,
  isCustomBase,
  type CustomThemeSettings,
  type ThemePreference,
} from '../themes'
import { CUSTOM_THEME, type Theme } from '../types/theme'
import { themeForPreference } from '../customTheme'
import { useSystemPreferences } from '../hooks/useSystemPreferences'
import { useBreakpoints } from '../hooks/useBreakpoints'
import { useThemeSetting } from '../ThemeContext'
import { FONT, SPACING } from '../constants/layout'
import { FIXED_RATING_SCALE, type RatingTiers } from '../constants/colors'
import { setRatingTiers, useRatingScale, useRatingTiers } from '../hooks/useRatingScale'
import { RELATIVE_SCALE_MIN_RATED } from '../utils/derive'
import { formatRating } from '../utils/format'

// The built-in primaries as one-click presets (deduped: OLED Black shares Default Dark's)
const PRESETS = [
  {
    label: 'Theme colors',
    colors: [...new Set(Object.values(THEMES).map((t) => t.token.colorPrimary))],
  },
]
// Decorative preview in a selector option: the theme's page background with four chart colors
function ThemeSwatch({ theme }: { theme: Theme }) {
  return (
    <span
      aria-hidden="true"
      className="theme-swatch"
      style={{
        display: 'inline-flex',
        gap: 3,
        padding: '3px 5px',
        borderRadius: 4,
        background: theme.contentBg,
        border: `1px solid ${theme.borderColor}`,
        flexShrink: 0,
      }}
    >
      {theme.chartColors.slice(0, 4).map((c, i) => (
        <span key={i} style={{ width: 8, height: 8, borderRadius: '50%', background: c }} />
      ))}
    </span>
  )
}

const BASE_OPTIONS = [
  { label: 'Dark', value: 'dark' },
  { label: 'Light', value: 'light' },
]
const RATING_TIER_OPTIONS: { label: string; value: RatingTiers }[] = [
  { label: 'Fixed', value: 'fixed' },
  { label: 'Relative to my library', value: 'relative' },
]
const RATING_TIERS_HELP_ID = 'rating-tiers-help'

// "Rating colors": fixed cutoffs or relative to the library, and the cutoffs in effect. Its own
// component, rendered only once the popover opens: the one shell spot that reads library data
// (useRatingScale → useTvData) — the cutoffs are the whole library's by definition.
function RatingTiersControl() {
  const mode = useRatingTiers()
  const scale = useRatingScale()
  const help =
    mode === 'relative' && scale === FIXED_RATING_SCALE
      ? `Using fixed cutoffs (fewer than ${RELATIVE_SCALE_MIN_RATED} rated shows)`
      : `Good ≥ ${formatRating(scale.high)} · poor < ${formatRating(scale.mid)}`
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: SPACING.xs }}>
      <Typography.Text aria-hidden="true" style={{ fontSize: FONT.small }}>
        Rating colors
      </Typography.Text>
      <Segmented
        id="rating-tiers"
        name="rating-tiers"
        aria-label="Rating colors"
        aria-describedby={RATING_TIERS_HELP_ID}
        size="small"
        options={RATING_TIER_OPTIONS}
        value={mode}
        onChange={(v) => setRatingTiers(v)}
      />
      <Typography.Text
        id={RATING_TIERS_HELP_ID}
        type="secondary"
        style={{ fontSize: FONT.caption }}
      >
        {help}
      </Typography.Text>
    </div>
  )
}

// Theme preference ('System', a theme name or 'Custom') — reads/sets it via context, like
// useTheme(). A Customize popover (every theme) holds the rating-color choice. Custom shows an accent picker + Dark / Light base switch; every change goes through
// setCustom (applies live, saves debounced) — the same path for drags, hex input and presets.
export function ThemeToggle() {
  const { preference, setPreference, custom, setCustom } = useThemeSetting()
  // Below md the header has no room for picker + switch + select inline (~300px at 320px wide):
  // the Custom controls move into a "Customize" popover
  const compact = !useBreakpoints().md
  const withAccent = (hex: string): CustomThemeSettings => ({
    ...custom,
    accent: hex.toLowerCase(),
  })
  // Option previews: System → what it resolves to now, Custom → the current custom theme
  const system = useSystemPreferences()
  // Deferred like AppThemeProvider's: a picker drag (a value per pointer move) doesn't rebuild the
  // Custom preview every frame
  const deferredCustom = useDeferredValue(custom)
  const previews = useMemo(
    () => new Map(THEME_OPTIONS.map((o) => [o, themeForPreference(o, system, deferredCustom)])),
    [system, deferredCustom]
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
        onChange={(c) => setCustom(withAccent(c.toHexString()))}
      >
        <Button
          id="theme-accent"
          size="small"
          aria-label={`Accent color ${custom.accent}`}
          icon={
            <span
              style={{
                display: 'block',
                width: 14,
                height: 14,
                borderRadius: 3,
                background: custom.accent,
              }}
            />
          }
        />
      </ColorPicker>
      <Segmented
        id="theme-base"
        name="theme-base"
        aria-label="Custom theme base"
        size="small"
        options={BASE_OPTIONS}
        value={custom.base}
        onChange={(v) => {
          if (isCustomBase(v)) setCustom({ ...custom, base: v })
        }}
      />
    </>
  )

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: SPACING.sm, flexShrink: 0 }}>
      {/* Custom on a wide header: its controls inline; below md they move into the popover */}
      {preference === CUSTOM_THEME && !compact && customControls}
      {/* Every theme: the Customize popover (rating colors; + the Custom controls when compact) */}
      <Popover
        trigger="click"
        placement="bottomRight"
        title="Customize"
        content={
          <div style={{ display: 'flex', flexDirection: 'column', gap: SPACING.md }}>
            {preference === CUSTOM_THEME && compact && (
              <div style={{ display: 'flex', alignItems: 'center', gap: SPACING.sm }}>
                {customControls}
              </div>
            )}
            <RatingTiersControl />
          </div>
        }
      >
        <Button
          id="theme-customize"
          size="small"
          aria-label="Customize theme"
          icon={<BgColorsOutlined />}
        />
      </Popover>
      <Select
        id="theme-select"
        aria-label="Theme"
        value={preference}
        onChange={setPreference}
        options={THEME_OPTIONS.map((n) => ({ label: n, value: n }))}
        // The selected value shows the plain name; the dropdown adds each theme's swatch, and System
        // names High Contrast while the OS asks for more contrast (not the expected dark / light)
        optionRender={(option) => {
          const preview = previews.get(option.value as ThemePreference)
          const label =
            option.value === SYSTEM_THEME && system.moreContrast && preview
              ? `${SYSTEM_THEME} (${preview.name})`
              : option.label
          return (
            <span
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: SPACING.sm,
              }}
            >
              <span>{label}</span>
              {preview && <ThemeSwatch theme={preview} />}
            </span>
          )
        }}
        popupMatchSelectWidth={false}
        style={{ width: compact ? 136 : 160 }}
        size="small"
      />
    </div>
  )
}
