import { describe, it, expect } from 'vitest'
import { buildSuggestionIndex, suggest } from './suggestions'
import { makeSeries } from './series.fixture'

const data = [
  makeSeries({
    tvId: 1,
    name: 'Breaking Bad',
    actors: ['Bryan Cranston', 'Aaron Paul'],
    creators: ['Vince Gilligan'],
  }),
  makeSeries({ tvId: 2, name: 'Pokémon', actors: ['Ikue Ōtani'], creators: ['Satoshi Tajiri'] }),
  makeSeries({
    tvId: 3,
    name: 'Better Call Saul',
    actors: ['Bob Odenkirk', 'Aaron Paul'],
    creators: ['Vince Gilligan', 'Peter Gould'],
  }),
  makeSeries({
    tvId: 4,
    name: 'Unbreakable Kimmy',
    actors: ['Ellie Kemper'],
    creators: ['Tina Fey'],
  }),
  makeSeries({ tvId: 5, name: 'constructor', actors: ['toString'], creators: ['__proto__'] }),
]
const index = buildSuggestionIndex(data)

describe('suggest', () => {
  it('case- and accent-insensitive', () => {
    expect(suggest(index, 'POKEMON').shows.map((s) => s.name)).toEqual(['Pokémon'])
    expect(suggest(index, 'otani').actors).toEqual(['Ikue Ōtani'])
  })

  it('name / word prefix before an inside match', () => {
    expect(suggest(index, 'break').shows.map((s) => s.name)).toEqual([
      'Breaking Bad',
      'Unbreakable Kimmy',
    ])
    expect(suggest(index, 'cran').actors).toEqual(['Bryan Cranston'])
  })

  it('people deduped, ranked by show count', () => {
    expect(suggest(index, 'aaron').actors).toEqual(['Aaron Paul'])
    expect(suggest(index, 'vince').creators).toEqual(['Vince Gilligan'])
    expect(suggest(index, 'a').actors[0]).toBe('Aaron Paul')
  })

  it('shows tie → most recent first; per-group limit', () => {
    expect(suggest(index, 'b', { perGroup: 2 }).shows.map((s) => s.name)).toEqual([
      'Better Call Saul',
      'Breaking Bad',
    ])
    expect(suggest(index, 'e', { perGroup: 1 }).actors).toHaveLength(1)
  })

  it('blank → the most recently watched shows, no people', () => {
    const r = suggest(index, '  ')
    expect(r.shows.map((s) => s.tvId)).toEqual([5, 4, 3, 2, 1])
    expect(r.actors).toEqual([])
    expect(r.creators).toEqual([])
  })

  it('inherited-key-like names are plain values', () => {
    expect(suggest(index, 'constructor').shows.map((s) => s.tvId)).toEqual([5])
    expect(suggest(index, 'tostring').actors).toEqual(['toString'])
    expect(suggest(index, 'proto').creators).toEqual(['__proto__'])
  })

  it('no match → empty groups', () => {
    expect(suggest(index, 'zzz')).toEqual({ shows: [], actors: [], creators: [], didYouMean: null })
  })
})

// v0.4.129
describe('suggest — did you mean', () => {
  const dym = (text: string, idx = index) => suggest(idx, text).didYouMean?.name ?? null

  it('a typo with no show-name match → the closest name', () => {
    expect(suggest(index, 'braking bad').shows).toEqual([])
    expect(dym('braking bad')).toBe('Breaking Bad')
    expect(dym('brekaing bad')).toBe('Breaking Bad')
    expect(dym('Beter Call')).toBe('Better Call Saul')
  })

  it('never when a show name matches', () => {
    expect(dym('breaking')).toBeNull()
    expect(dym('break')).toBeNull()
  })

  it('never under 3 normalized characters, or for blank text', () => {
    expect(dym('bx')).toBeNull()
    expect(dym('  ')).toBeNull()
    expect(dym('!!!')).toBeNull()
  })

  it('name words only: an actor-name typo suggests no show', () => {
    expect(dym('odenkrik')).toBeNull()
  })

  it('nothing close → null; people suggestions are unaffected', () => {
    expect(dym('zzzzzz')).toBeNull()
    const r = suggest(index, 'aaron')
    expect(r.actors).toEqual(['Aaron Paul'])
    expect(r.didYouMean).toBeNull()
  })

  // v0.4.132: a correct person name is not a typo of a show name one edit away
  it('never when an actor or creator matches', () => {
    const people = buildSuggestionIndex([
      makeSeries({
        tvId: 1,
        name: 'Da Vinci',
        actors: ['Tom Riley'],
        creators: ['Vince Gilligan'],
      }),
      makeSeries({ tvId: 2, name: 'Riles', actors: ['Tom Riley'] }),
    ])
    expect(suggest(people, 'vince').creators).toEqual(['Vince Gilligan'])
    expect(dym('vince', people)).toBeNull()
    expect(suggest(people, 'riley').actors).toEqual(['Tom Riley'])
    expect(dym('riley', people)).toBeNull()
    expect(dym('vinci', people)).toBeNull() // a show name matches
    expect(dym('vincy', people)).toBe('Da Vinci')
  })

  it('equal scores → the more recently watched (later) show', () => {
    const twins = buildSuggestionIndex([
      makeSeries({ tvId: 1, name: 'Dark' }),
      makeSeries({ tvId: 2, name: 'Dart' }),
    ])
    expect(suggest(twins, 'darx').didYouMean?.tvId).toBe(2)
  })
})
