import { describe, it, expect } from 'vitest'
import { getTvIndex } from './tvIndex'
import { makeSeries } from './series.fixture'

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
    expect(byId.get(3)?.name).toBe('Beta')
    expect(byId.get(99)).toBeUndefined()
    expect(position.get(7)).toBe(0)
    expect(position.get(3)).toBe(1)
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

  it('handles an empty library', () => {
    const empty = getTvIndex([])
    expect(empty.byId.size).toBe(0)
    expect(empty.search.size).toBe(0)
    expect(empty.searchWords.size).toBe(0)
  })
})
