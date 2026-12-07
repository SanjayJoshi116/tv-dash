import { useCallback, useState, type CSSProperties } from 'react'
import type { TvSeries } from '../types/series'
import { tmdbSrcSet } from '../utils/posterUrl'
import { PosterPlaceholder } from './PosterPlaceholder'
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion'
import { MOTION, transition } from '../constants/motion'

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

// Poster image (fades in once loaded; at once under reduced motion) with the initials placeholder
// (PosterPlaceholder) for an unknown (null) OR broken/404 posterUrl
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
  // Which URL has loaded (fade-in), so a new posterUrl fades in again
  const [loadedUrl, setLoadedUrl] = useState<string | null>(null)
  const reducedMotion = usePrefersReducedMotion()
  const url = series.posterUrl
  const srcSet = url != null ? tmdbSrcSet(url) : undefined
  // A cached image can finish before React attaches onLoad: mark it loaded on mount so it never
  // stays at opacity 0
  const imgRef = useCallback(
    (img: HTMLImageElement | null) => {
      if (img?.complete && img.naturalWidth > 0 && url != null) setLoadedUrl(url)
    },
    [url]
  )
  const visible = reducedMotion || loadedUrl === url
  return url != null && failedUrl !== url ? (
    <img
      // src stays the original URL (no-srcset fallback); TMDB URLs also offer smaller renditions
      src={url}
      srcSet={srcSet}
      sizes={srcSet ? (sizes ?? (typeof width === 'number' ? `${width}px` : undefined)) : undefined}
      alt={series.name}
      loading="lazy"
      decoding="async"
      ref={imgRef}
      onLoad={() => setLoadedUrl(url)}
      onError={() => setFailedUrl(url)}
      data-morph={morphAttr}
      style={{
        ...box,
        objectFit: 'cover',
        opacity: visible ? 1 : 0,
        transition: transition(MOTION.posterFade, reducedMotion),
      }}
    />
  ) : (
    <PosterPlaceholder series={series} size={iconSize} bg={bg} style={box} morph={morphAttr} />
  )
}
