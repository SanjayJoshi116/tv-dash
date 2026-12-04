import { useTheme } from '../ThemeContext'

// The app's TV mark (public/tv.svg's artwork) in theme colors: frame / antenna / stand in the
// primary color, screen in the poster-fallback surface, play mark in chart text. Decorative —
// the wrapper names it ("TV Dashboard").
export function AppLogo({ size = 28 }: { size?: number }) {
  const theme = useTheme()
  const primary = theme.token.colorPrimary
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      aria-hidden="true"
      focusable="false"
      style={{ flexShrink: 0, display: 'block' }}
    >
      <path
        d="M22 6l10 9 10-9"
        fill="none"
        stroke={primary}
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect x="4" y="15" width="56" height="38" rx="8" fill={primary} />
      <rect x="10" y="21" width="44" height="26" rx="4" fill={theme.posterFallbackBg} />
      <path d="M28 27v14l11-7z" fill={theme.chartText} />
      <rect x="18" y="55" width="28" height="4" rx="2" fill={primary} />
    </svg>
  )
}
