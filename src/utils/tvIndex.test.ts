import { describe, it, expect } from 'vitest'
import type { TvSeries } from '../types/series'
import { getTvIndex, searchFields } from './tvIndex'
import { normalizeText } from './fuzzy'
import { makeSeries, seededRandom, tvId } from './series.fixture'

const data = [
  makeSeries({ tvId: 7, name: 'Alpha', actors: ['Ann Actor'], keywords: ['heist'] }),
  makeSeries({ tvId: 3, name: 'Beta', genres: ['Crime'], networks: ['HBO'] }),
]

describe('getTvIndex', () => {
  it('is computed once per data array', () => {
    expect(getTvIndex(data)).toBe(getTvIndex(data))
    expect(getTvIndex([...data])).not.toBe(getTvIndex(data))
  })

  it('maps TV ID → show and → CSV position', () => {
    const { byId, position } = getTvIndex(data)
    expect(byId.get(tvId(3))?.name).toBe('Beta')
    expect(byId.get(tvId(99))).toBeUndefined()
    expect(position.get(tvId(7))).toBe(0)
    expect(position.get(tvId(3))).toBe(1)
  })

  it('search text is normalized per field (case, accents, punctuation) and newline-joined', () => {
    const { search } = getTvIndex(data)
    expect(search.get(data[0])).toContain('alpha\nann actor')
    const accented = makeSeries({ name: 'Pokémon: The Série', actors: ['Zoë  Doe-Smith'], keywords: [], genres: [], creators: [], networks: [] })
    expect(getTvIndex([accented]).search.get(accented)).toBe('pokemon the serie\nzoe doe smith')
    expect(search.get(data[0])).toContain('heist')
    expect(search.get(data[1])).toContain('crime')
    expect(search.get(data[1])).toContain('hbo')
  })

  it('searchWords: the distinct words of the search text, computed once', () => {
    const s = makeSeries({ name: 'Doctor Who', actors: ['Who Doctor', 'Jodie Whittaker'], keywords: [], genres: [], creators: [], networks: [] })
    const index = getTvIndex([s])
    expect(index.searchWords.get(s)).toEqual(['doctor', 'who', 'jodie', 'whittaker'])
    expect(index.searchWords).toBe(index.searchWords)
  })

  // v0.4.128: one normalizeText call per show — the same text as the former per-field build
  it('one-pass search text equals normalizing each field and joining', () => {
    const perField = (s: TvSeries) => searchFields(s).map(f => normalizeText(f)).join('\n')
    const odd = [
      makeSeries({ tvId: 1, name: '', actors: ['  ', 'Zoë\nDoe'], keywords: ['!!'], genres: ['Sci-Fi & Fantasy'], creators: ['ΟΔΟΣ'], networks: ['Σ', "it's"] }),
      makeSeries({ tvId: 2, name: 'Breaking\r\nBad', actors: [], keywords: [], genres: [], creators: [], networks: [] }),
      makeSeries({ tvId: 3, name: ' — ', actors: ['Ça\tva', 'İstanbul'], keywords: ['ﬁre', '①'], genres: ['', ''], creators: [], networks: ['1,000'] }),
    ]
    const pool = ['Ann', 'Émile Zoë', 'Doe-Smith', ' x ', '', '!', 'Σοφία', 'İ', 'ﬀ', 'a\nb', '\t', "O'Brien", '日本', '١٢٣']
    const { some } = seededRandom()
    const generated = Array.from({ length: 500 }, (_, i) => makeSeries({
      tvId: 10 + i, name: some(pool).join(' '), actors: some(pool), keywords: some(pool), genres: some(pool), creators: some(pool), networks: some(pool),
    }))
    for (const s of [...data, ...odd, ...generated]) {
      expect(getTvIndex([s]).search.get(s), JSON.stringify(searchFields(s))).toBe(perField(s))
    }
  })

  it('a query never matches across two fields', () => {
    const s = makeSeries({ name: 'Breaking', actors: ['Bad Actor'], keywords: [], genres: [], creators: [], networks: [] })
    const text = getTvIndex([s]).search.get(s) ?? ''
    expect(text.includes(normalizeText('breaking bad'))).toBe(false)
    expect(text.includes(normalizeText('bad actor'))).toBe(true)
  })

  it('handles an empty library', () => {
    const empty = getTvIndex([])
    expect(empty.byId.size).toBe(0)
    expect(empty.search.size).toBe(0)
    expect(empty.searchWords.size).toBe(0)
  })
})
