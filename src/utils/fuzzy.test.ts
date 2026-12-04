import { describe, expect, it } from 'vitest'
import { makeSeries } from './series.fixture'
import {
  bestShowMatches,
  closeMatchScore,
  closestPath,
  decodeSafe,
  editDistance,
  normalizeForMatch,
  normalizeText,
  similarity,
} from './fuzzy'

const library = [
  makeSeries({ tvId: 1, name: 'Breaking Bad' }),
  makeSeries({ tvId: 2, name: 'Better Call Saul' }),
  makeSeries({ tvId: 3, name: 'Pokémon' }),
  makeSeries({ tvId: 4, name: 'The Office' }),
  makeSeries({ tvId: 5, name: 'Bad Sisters' }),
]
const names = (text: string, data = library) => bestShowMatches(text, data).map((s) => s.name)

describe('normalizeForMatch', () => {
  it('decodes, lowercases, strips diacritics, collapses separators', () => {
    expect(normalizeForMatch('Breaking-Bad')).toBe('breaking bad')
    expect(normalizeForMatch('the__office%20US')).toBe('the office us')
    expect(normalizeForMatch('Pokémon')).toBe('pokemon')
    expect(normalizeForMatch('  ---  ')).toBe('')
  })

  it('a malformed percent sequence never throws — the raw text is used', () => {
    expect(decodeSafe('%E0%A4%A')).toBe('%E0%A4%A')
    expect(() => normalizeForMatch('%E0%A4%A')).not.toThrow()
    expect(normalizeForMatch('%E0%A4%A')).toBe('e0 a4 a')
  })

  it('normalizeText never decodes (route params are already decoded)', () => {
    expect(normalizeForMatch('a%41')).toBe('aa')
    expect(normalizeText('a%41')).toBe('a 41')
    expect(normalizeText('Pokémon')).toBe('pokemon')
  })

  // v0.4.128: the search index normalizes all of a show's fields in one call
  it('keepNewlines: "\\n" stays a separator, inner whitespace / punctuation collapses, empty lines are kept', () => {
    expect(normalizeText('a\nb', { keepNewlines: true })).toBe('a\nb')
    expect(normalizeText('a\nb')).toBe('a b')
    expect(
      normalizeText('  Zoë  Doe-Smith \n\t Pokémon: The Série!  ', { keepNewlines: true })
    ).toBe('zoe doe smith\npokemon the serie')
    expect(normalizeText('a\n!!\n\nb', { keepNewlines: true })).toBe('a\n\n\nb')
    expect(normalizeText('\n', { keepNewlines: true })).toBe('\n')
  })

  it('keepNewlines: each line equals normalizeText of that line', () => {
    const lines = ['  Breaking ', 'Bad!', '', '— ', 'ΟΔΟΣ', 'Σ', "it's", 'Ça\tva', 'x\r', '1,000']
    expect(normalizeText(lines.join('\n'), { keepNewlines: true })).toBe(
      lines.map((l) => normalizeText(l)).join('\n')
    )
  })
})

describe('similarity', () => {
  it('1 for equal (after normalizing), 0 for nothing shared / empty', () => {
    expect(similarity('Breaking Bad', 'breaking-bad')).toBe(1)
    expect(similarity('abc', 'xyz')).toBe(0)
    expect(similarity('', 'abc')).toBe(0)
  })

  it('closer strings score higher', () => {
    expect(similarity('breakng bad', 'Breaking Bad')).toBeGreaterThan(
      similarity('breakng bad', 'Bad Sisters')
    )
  })
})

describe('bestShowMatches', () => {
  it('a slug finds its show first', () => {
    expect(names('breaking-bad')[0]).toBe('Breaking Bad')
  })

  it('diacritics are insignificant (pokemon → Pokémon)', () => {
    expect(names('pokemon')).toEqual(['Pokémon'])
  })

  it('a name starting with the text counts as a strong match', () => {
    expect(names('the-off')[0]).toBe('The Office')
  })

  it('weak matches are left out; nothing matching → []', () => {
    expect(names('zzzz-qqqq')).toEqual([])
    expect(names('')).toEqual([])
    expect(names('%E0%A4%A')).toEqual([])
  })

  it('at most n, best first', () => {
    const many = Array.from({ length: 6 }, (_, i) => makeSeries({ tvId: i + 1, name: `Show ${i}` }))
    expect(bestShowMatches('show', many)).toHaveLength(3)
    expect(bestShowMatches('show', many, 5)).toHaveLength(5)
  })

  it('ties → the more recently watched (later row) first', () => {
    const twins = [makeSeries({ tvId: 1, name: 'Dark' }), makeSeries({ tvId: 2, name: 'Dark' })]
    expect(bestShowMatches('dark', twins).map((s) => s.tvId)).toEqual([2, 1])
  })

  it('blank names are never suggested', () => {
    expect(bestShowMatches('untitled', [makeSeries({ name: '' })])).toEqual([])
  })
})

describe('closestPath', () => {
  const paths = ['/', '/shows', '/stats']

  it('a typo in the first segment → that page', () => {
    expect(closestPath('/stat', paths)).toBe('/stats')
    expect(closestPath('/show', paths)).toBe('/shows')
    expect(closestPath('/Stast', paths)).toBe('/stats') // transposition
    expect(closestPath('/statistics', paths)).toBeNull()
  })

  it('unrelated paths → null; never `/`', () => {
    expect(closestPath('/wp-admin', paths)).toBeNull()
    expect(closestPath('/x', paths)).toBeNull()
    expect(closestPath('/', paths)).toBeNull()
  })

  it('only the first segment counts', () => {
    expect(closestPath('/shows/1/extra', paths)).toBe('/shows')
  })

  it('malformed encoding never throws', () => {
    expect(() => closestPath('/%E0%A4%A', paths)).not.toThrow()
  })
})

describe('editDistance', () => {
  it('insert / delete / substitute / transpose cost 1', () => {
    expect(editDistance('stat', 'stats')).toBe(1)
    expect(editDistance('stats', 'stat')).toBe(1)
    expect(editDistance('stbts', 'stats')).toBe(1)
    expect(editDistance('sttas', 'stats')).toBe(1)
    expect(editDistance('', 'abc')).toBe(3)
  })
})

describe('closeMatchScore', () => {
  const words = ['breaking', 'bad', 'bryan', 'cranston']

  it('a prefix (or the whole word) scores 0', () => {
    expect(closeMatchScore(['break'], words)).toBe(0)
    expect(closeMatchScore(['bad', 'cranston'], words)).toBe(0)
  })

  it('4–7 letters: one edit allowed; 8+: two', () => {
    expect(closeMatchScore(['brean'], words)).toBe(1) // bryan, 5 letters
    expect(closeMatchScore(['brxxn'], words)).toBeNull() // 2 edits on 5 letters
    expect(closeMatchScore(['breking'], words)).toBe(1) // 7 letters
    expect(closeMatchScore(['cransotm'], words)).toBe(2) // 8 letters: transposition + substitution
    expect(closeMatchScore(['crxnsxtm'], words)).toBeNull() // 3 edits
  })

  it('words under 4 letters match only exactly or as a prefix', () => {
    expect(closeMatchScore(['bda'], words)).toBeNull()
    expect(closeMatchScore(['ba'], words)).toBe(0)
    expect(closeMatchScore(['bed'], words)).toBeNull()
  })

  it('every query word must match; the score is the sum of the best per word', () => {
    expect(closeMatchScore(['breking', 'cranstom'], words)).toBe(2)
    expect(closeMatchScore(['breking', 'zzzz'], words)).toBeNull()
    expect(closeMatchScore([], words)).toBeNull()
    expect(closeMatchScore(['bad'], [])).toBeNull()
  })
})
