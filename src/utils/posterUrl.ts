// TMDB poster renditions. Only https://image.tmdb.org/t/p/w<N>/… URLs are rewritten; `original`
// and any other host are left exactly as they are.

const TMDB_SIZED = /^(https:\/\/image\.tmdb\.org\/t\/p\/)w\d+\//

export const TMDB_POSTER_SIZES = ['w92', 'w185', 'w342', 'w500'] as const
export type TmdbPosterSize = (typeof TMDB_POSTER_SIZES)[number]

export const isTmdbSized = (url: string): boolean => TMDB_SIZED.test(url)

// The same poster in another TMDB rendition; any other URL unchanged
export const tmdbSized = (url: string, size: TmdbPosterSize): string =>
  url.replace(TMDB_SIZED, `$1${size}/`)

// `srcset` offering every rendition (the browser picks one for the drawn size + DPR);
// undefined for a URL that isn't a TMDB sized URL
export function tmdbSrcSet(url: string): string | undefined {
  if (!isTmdbSized(url)) return undefined
  return TMDB_POSTER_SIZES.map((size) => `${tmdbSized(url, size)} ${size.slice(1)}w`).join(', ')
}

// The one poster host the app loads from (what series-search.py writes). The CSV is untrusted: any
// other address (another host, http:, data:, javascript:, relative, garbage) is never requested.
const POSTER_HOST = 'image.tmdb.org'

/** Whether a poster URL from the CSV may reach `<img src>`: https on the TMDB image host. Blank = no poster, allowed. */
export function isAllowedPosterUrl(url: string): boolean {
  if (url.trim() === '') return true
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    return false
  }
  return parsed.protocol === 'https:' && parsed.hostname === POSTER_HOST
}
