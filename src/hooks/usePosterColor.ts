import { useEffect, useState } from 'react'
import { dominantColor, smallPosterUrl } from '../utils/posterColor'

// Session cache: poster URL → its dominant color (null = unreadable / greyscale — not retried)
const cache = new Map<string, string | null>()

// Tests only: forget every sampled poster
export function clearPosterColorCache(): void {
  cache.clear()
}

const SAMPLE_W = 24
const SAMPLE_H = 36

// Draws the image small and reads its pixels; a CORS-tainted canvas throws (SecurityError) → null
function sample(img: HTMLImageElement): string | null {
  try {
    const canvas = document.createElement('canvas')
    canvas.width = SAMPLE_W
    canvas.height = SAMPLE_H
    const ctx = canvas.getContext('2d')
    if (!ctx) return null
    ctx.drawImage(img, 0, 0, SAMPLE_W, SAMPLE_H)
    return dominantColor(ctx.getImageData(0, 0, SAMPLE_W, SAMPLE_H).data)
  } catch {
    return null
  }
}

// The poster's dominant color, or null (none yet / no poster / unreadable). Loads a separate small
// image with crossOrigin="anonymous" — the visible poster <img> stays without it, so a CDN that
// drops its CORS header only loses the tint, never the poster. State is URL-keyed (like
// PosterThumb's error state), so the previous show's late result is never shown for the next one.
export function usePosterColor(url: string | null | undefined): string | null {
  const [result, setResult] = useState<{ url: string; color: string | null } | null>(null)

  useEffect(() => {
    if (!url || cache.has(url)) return
    let cancelled = false
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.decoding = 'async'
    img.onload = () => {
      if (cancelled) return
      const color = sample(img)
      cache.set(url, color)
      setResult({ url, color })
    }
    img.onerror = () => {
      if (cancelled) return
      cache.set(url, null)
      setResult({ url, color: null })
    }
    img.src = smallPosterUrl(url)
    return () => {
      cancelled = true
      img.onload = null
      img.onerror = null
    }
  }, [url])

  if (!url) return null
  if (cache.has(url)) return cache.get(url) ?? null
  return result?.url === url ? result.color : null
}
