import { describe, it, expect } from 'vitest'
import { isAllowedPosterUrl, isTmdbSized, tmdbSized, tmdbSrcSet } from './posterUrl'

const TMDB = 'https://image.tmdb.org/t/p/w500/abc.jpg'

describe('tmdbSized', () => {
  it('rewrites a TMDB w<N> URL to the requested size', () => {
    expect(tmdbSized(TMDB, 'w92')).toBe('https://image.tmdb.org/t/p/w92/abc.jpg')
    expect(tmdbSized('https://image.tmdb.org/t/p/w1280/x.png', 'w342')).toBe(
      'https://image.tmdb.org/t/p/w342/x.png'
    )
  })

  it('leaves original, other hosts and http unchanged', () => {
    for (const url of [
      'https://image.tmdb.org/t/p/original/abc.jpg',
      'https://example.com/t/p/w500/abc.jpg',
      'http://image.tmdb.org/t/p/w500/abc.jpg',
      '',
    ]) {
      expect(tmdbSized(url, 'w92')).toBe(url)
      expect(isTmdbSized(url)).toBe(false)
    }
  })
})

describe('tmdbSrcSet', () => {
  it('lists every rendition with its width', () => {
    expect(tmdbSrcSet(TMDB)).toBe(
      'https://image.tmdb.org/t/p/w92/abc.jpg 92w, https://image.tmdb.org/t/p/w185/abc.jpg 185w, ' +
        'https://image.tmdb.org/t/p/w342/abc.jpg 342w, https://image.tmdb.org/t/p/w500/abc.jpg 500w'
    )
  })

  it('undefined for non-TMDB URLs', () => {
    expect(tmdbSrcSet('https://example.com/p.jpg')).toBeUndefined()
    expect(tmdbSrcSet('https://image.tmdb.org/t/p/original/abc.jpg')).toBeUndefined()
  })
})

describe('isAllowedPosterUrl', () => {
  it('allows https on image.tmdb.org, and blank (no poster)', () => {
    for (const url of [
      TMDB,
      'https://image.tmdb.org/t/p/original/abc.jpg',
      'https://IMAGE.tmdb.org/t/p/w92/a.png',
      '',
      '  ',
    ]) {
      expect(isAllowedPosterUrl(url), url).toBe(true)
    }
  })

  it('rejects http, other hosts, data:, javascript:, relative paths and garbage', () => {
    for (const url of [
      'http://image.tmdb.org/t/p/w500/abc.jpg',
      'https://tracker.example/pixel.gif',
      'https://image.tmdb.org.evil.example/t/p/w500/abc.jpg',
      'https://evil.example/image.tmdb.org/abc.jpg',
      'data:image/png;base64,iVBORw0KGgo=',
      'javascript:alert(1)',
      '/t/p/w500/abc.jpg',
      '//image.tmdb.org/t/p/w500/abc.jpg',
      'not a url',
    ]) {
      expect(isAllowedPosterUrl(url), url).toBe(false)
    }
  })
})
