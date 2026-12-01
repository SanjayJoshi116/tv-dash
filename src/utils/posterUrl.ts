// TMDB poster renditions. Only https://image.tmdb.org/t/p/w<N>/… URLs are rewritten; `original`
// and any other host are left exactly as they are.

const TMDB_SIZED = /^(https:\/\/image\.tmdb\.org\/t\/p\/)w\d+\//

export const TMDB_POSTER_SIZES = ['w92', 'w185', 'w342', 'w500'] as const
export type TmdbPosterSize = (typeof TMDB_POSTER_SIZES)[number]

export const isTmdbSized = (url: string): boolean => TMDB_SIZED.test(url)

// The same poster in another TMDB rendition; any other URL unchanged
export const tmdbSized = (url: string, size: TmdbPosterSize): string => url.replace(TMDB_SIZED, `$1${size}/`)

// `srcset` offering every rendition (the browser picks one for the drawn size + DPR);
// undefined for a URL that isn't a TMDB sized URL
export function tmdbSrcSet(url: string): string | undefined {
  if (!isTmdbSized(url)) return undefined
  return TMDB_POSTER_SIZES.map(size => `${tmdbSized(url, size)} ${size.slice(1)}w`).join(', ')
}
