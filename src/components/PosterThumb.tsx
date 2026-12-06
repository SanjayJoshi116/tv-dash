import { useState, type CSSProperties } from 'react'
import { VideoCameraOutlined } from '@ant-design/icons'
import type { TvSeries } from '../types/series'
import { tmdbSrcSet } from '../utils/posterUrl'

interface Props {
  series: TvSeries
  width: number | string
  height: number | string
  iconSize: number
  bg: string
  radius?: number
  style?: CSSProperties
  // Drawn width for the srcset (e.g. a grid column); a numeric `width` gives `<width>px` by itself
  sizes?: string | undefined
  // A poster inside a ShowLink: it moves into Show Detail's hero during the page transition when
  // that link is clicked (`data-morph`, utils/posterMorph.ts)
  morph?: boolean
}

// Poster image with VideoCameraOutlined fallback for an unknown (null) OR broken/404 posterUrl
export function PosterThumb({
  series,
  width,
  height,
  iconSize,
  bg,
  radius = 4,
  style,
  sizes,
  morph = false,
}: Props) {
  const box: CSSProperties = {
    width,
    height,
    borderRadius: radius,
    flexShrink: 0,
    ...style,
  }
  const morphAttr = morph ? 'card' : undefined
  // Tracks which URL failed, so a different posterUrl gets a fresh attempt
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  const url = series.posterUrl
  const srcSet = url != null ? tmdbSrcSet(url) : undefined
  return url != null && failedUrl !== url ? (
    <img
      // src stays the original URL (no-srcset fallback); TMDB URLs also offer smaller renditions
      src={url}
      srcSet={srcSet}
      sizes={srcSet ? (sizes ?? (typeof width === 'number' ? `${width}px` : undefined)) : undefined}
      alt={series.name}
      loading="lazy"
      onError={() => setFailedUrl(url)}
      data-morph={morphAttr}
      style={{ ...box, objectFit: 'cover' }}
    />
  ) : (
    <div
      data-morph={morphAttr}
      style={{
        ...box,
        background: bg,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <VideoCameraOutlined style={{ fontSize: iconSize, opacity: 0.4 }} />
    </div>
  )
}
