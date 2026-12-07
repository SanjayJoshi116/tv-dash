import type { CSSProperties } from 'react'
import type { TvSeries } from '../types/series'
import { useTheme } from '../ThemeContext'
import { posterPlaceholderColors } from '../constants/colors'
import { showName } from '../utils/derive'
import { posterInitials } from '../utils/format'

interface Props {
  series: Pick<TvSeries, 'name' | 'genres'>
  // The placeholder's scale (PosterThumb's `iconSize`): below 14 one initial, else up to two; the
  // letters' font size follows it
  size: number
  // The plain placeholder background (every caller: theme.posterFallbackBg)
  bg: string
  // The box (width / height / radius / border …) — the placeholder fills it
  style?: CSSProperties
  // `data-morph` (utils/posterMorph.ts), forwarded as is
  morph?: string | undefined
}

// A missing / broken poster: the show's initials over a gradient tinted by its first genre's chart
// color (constants/colors.ts posterPlaceholderColors). The letters are decorative (aria-hidden): the
// surrounding link / card carries the show's name. `data-poster-placeholder` is the e2e hook.
export function PosterPlaceholder({ series, size, bg, style, morph }: Props) {
  const theme = useTheme()
  const { from, to, text } = posterPlaceholderColors(series.genres, theme.chartColors, bg)
  const initials = posterInitials(showName(series), size < 14 ? 1 : 2)
  return (
    <div
      data-poster-placeholder=""
      data-morph={morph}
      style={{
        ...style,
        background: from === to ? to : `linear-gradient(135deg, ${from}, ${to})`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
      }}
    >
      <span
        aria-hidden="true"
        style={{
          color: text,
          fontSize: Math.round(size * 0.85),
          fontWeight: 600,
          lineHeight: 1,
          letterSpacing: '0.02em',
          userSelect: 'none',
        }}
      >
        {initials}
      </span>
    </div>
  )
}
