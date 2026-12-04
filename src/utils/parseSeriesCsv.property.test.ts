// Property-based tests (fast-check, v0.4.115): the parser's invariants over generated cell text,
// on top of the example tests in parseSeriesCsv.test.ts. Fixed seed + run count so CI is
// deterministic; FC_SEED / FC_RUNS override them for a local hunt (`FC_RUNS=5000 npx vitest run
// parseSeriesCsv.property`). A counterexample becomes an example test next to the fix.
import { env } from 'node:process'
import fc from 'fast-check'
import Papa from 'papaparse'
import { describe, expect, it } from 'vitest'
import type { TvSeries } from '../types/series'
import { CSV_COLUMNS, parseSeriesCsv, unguardCell, type ColumnKind } from './parseSeriesCsv'
import { csv } from './parseSeriesCsv.fixture'
import { isAllowedPosterUrl } from './posterUrl'

fc.configureGlobal({ seed: Number(env.FC_SEED ?? 20261202), numRuns: Number(env.FC_RUNS ?? 200) })

type Column = (typeof CSV_COLUMNS)[number]
const ID_INDEX = CSV_COLUMNS.findIndex((c) => c.kind === 'id')
const fieldsOf = (kind: ColumnKind): (keyof TvSeries)[] =>
  CSV_COLUMNS.filter((c) => c.kind === kind).map((c) => c.field)

// One CSV data line from cells in CSV_COLUMNS order (Papa quotes commas, quotes and newlines)
const line = (cells: readonly string[]): string =>
  Papa.unparse([cells as string[]], { newline: '\n' })

// Cell text by meaningful class: blank / N/A, numbers good and bad, lists, quoting hazards, formula
// prefixes, poster-ish URLs and arbitrary unicode (graphemes, so emoji and combining marks appear)
const listItem = fc.oneof(
  fc.string({ unit: 'grapheme', maxLength: 8 }),
  fc.integer({ min: -3, max: 30 }).map(String),
  fc.constantFrom(' ', '', '1', 'Drama')
)
const cellArb: fc.Arbitrary<string> = fc.oneof(
  fc.constantFrom('', ' ', 'N/A', 'n/a', ' N/A '),
  fc.constantFrom(
    '0',
    '-1',
    '1.5',
    '1e7',
    '1e400',
    'NaN',
    'Infinity',
    '  7 ',
    '12',
    '0x10',
    '1,000'
  ),
  fc.integer({ min: -5, max: 2000 }).map(String),
  fc.double({ noNaN: false }).map(String),
  fc.array(listItem, { maxLength: 6 }).map((a) => a.join(',')),
  fc.constantFrom(
    'a "quoted" b',
    'line1\nline2',
    'x\r\ny',
    ',,',
    '"',
    "'@x",
    "'",
    '\t',
    '=1+1',
    "'=1+1"
  ),
  fc.constantFrom(
    'https://image.tmdb.org/t/p/w500/a.jpg',
    'http://image.tmdb.org/t/p/w500/a.jpg',
    'https://tracker.example/p.gif',
    'data:image/png;base64,AA',
    'javascript:alert(1)'
  ),
  fc.string({ unit: 'grapheme', maxLength: 40 })
)

// A row with a valid TV ID and arbitrary text in every other column
const rowCellsArb = (id: number): fc.Arbitrary<string[]> =>
  fc.tuple(...CSV_COLUMNS.map((c: Column) => (c.kind === 'id' ? fc.constant(String(id)) : cellArb)))

const parseOne = (cells: readonly string[]): TvSeries => {
  const { rows } = parseSeriesCsv(csv(line(cells)))
  expect(rows).toHaveLength(1)
  return rows[0]!
}

// What the parser accepts as a TV ID (the oracle for property 7): a positive integer after Number()
const validId = (s: string): number | null => {
  const n = s.trim() === '' ? NaN : Number(s)
  return Number.isInteger(n) && n > 0 ? n : null
}

describe('parseSeriesCsv properties', () => {
  it('1. a row with a valid TV ID and any other cell text parses, as one row', () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 1e9 }).chain(rowCellsArb), (cells) => {
        expect(() => parseOne(cells)).not.toThrow()
      })
    )
  })

  it('2. numbers: optNumber / seasons are null or finite > 0 (seasons an integer ≤ 1000); number fields finite', () => {
    fc.assert(
      fc.property(rowCellsArb(1), (cells) => {
        const s = parseOne(cells)
        for (const f of fieldsOf('optNumber')) {
          const v = s[f] as number | null
          expect(v === null || (Number.isFinite(v) && v > 0), `${f}: ${v}`).toBe(true)
        }
        for (const f of fieldsOf('seasons')) {
          const v = s[f] as number | null
          expect(v === null || (Number.isInteger(v) && v > 0 && v <= 1000), `${f}: ${v}`).toBe(true)
        }
        for (const f of fieldsOf('number')) expect(Number.isFinite(s[f] as number), f).toBe(true)
      })
    )
  })

  it('3. optString: blank / N/A → null; anything else is trimmed, non-empty text', () => {
    fc.assert(
      fc.property(rowCellsArb(1), (cells) => {
        const s = parseOne(cells)
        CSV_COLUMNS.forEach((c, i) => {
          if (c.kind !== 'optString') return
          const v = s[c.field] as string | null
          const cell = (unguardCell(cells[i]) ?? '').trim()
          if (cell === '' || cell.toUpperCase() === 'N/A') expect(v, c.field).toBeNull()
          else expect(v, c.field).toBe(cell)
        })
      })
    )
  })

  it('4. seasonsWatched: unique positive integers', () => {
    fc.assert(
      fc.property(rowCellsArb(1), (cells) => {
        const { seasonsWatched } = parseOne(cells)
        expect(seasonsWatched.every((n) => Number.isInteger(n) && n > 0)).toBe(true)
        expect(new Set(seasonsWatched).size).toBe(seasonsWatched.length)
      })
    )
  })

  it('5. lists: no blank entries, no duplicates, each trimmed', () => {
    fc.assert(
      fc.property(rowCellsArb(1), (cells) => {
        const s = parseOne(cells)
        for (const f of fieldsOf('list')) {
          const list = s[f] as string[]
          expect(
            list.every((x) => x !== '' && x === x.trim()),
            f
          ).toBe(true)
          expect(new Set(list).size, f).toBe(list.length)
        }
      })
    )
  })

  it('6. text cells round-trip unchanged; a guarded formula cell loses only its apostrophe', () => {
    const textFields = fieldsOf('string')
    const text = fc.string({ unit: 'grapheme', maxLength: 40 })
    fc.assert(
      fc.property(
        rowCellsArb(1),
        text,
        fc.constantFrom('=', '+', '-', '@', '\t'),
        (cells, value, formula) => {
          const nameIndex = CSV_COLUMNS.findIndex((c) => c.field === 'name')
          const plain = cells.map((cell, i) =>
            CSV_COLUMNS[i]!.kind === 'string'
              ? unguardCell(value) === value
                ? value
                : `x${value}`
              : cell
          )
          const s = parseOne(plain)
          for (const f of textFields)
            expect(s[f], f).toBe(plain[CSV_COLUMNS.findIndex((c) => c.field === f)])
          const guarded = [...plain]
          guarded[nameIndex] = `'${formula}${value}`
          expect(parseOne(guarded).name).toBe(`${formula}${value}`)
        }
      )
    )
  })

  it('7. invalid / duplicate TV IDs are skipped with a warning each; fatal only when every row is', () => {
    const idArb = fc.oneof(
      fc.integer({ min: 1, max: 5 }).map(String),
      fc.constantFrom('', '0', '-1', 'abc', '1.5', ' 3 ', '2.0', '1e400'),
      fc.string({ maxLength: 4 })
    )
    fc.assert(
      fc.property(
        fc.array(idArb, { minLength: 1, maxLength: 8 }),
        rowCellsArb(1),
        (ids, template) => {
          const text = csv(
            ...ids.map((id) => line(template.map((cell, i) => (i === ID_INDEX ? id : cell))))
          )
          const seen = new Set<number>()
          const kept: number[] = []
          for (const id of ids) {
            const n = validId(id)
            if (n != null && !seen.has(n)) {
              seen.add(n)
              kept.push(n)
            }
          }
          if (kept.length === 0) {
            expect(() => parseSeriesCsv(text)).toThrow(/no valid rows/)
            return
          }
          const { rows, warnings } = parseSeriesCsv(text)
          expect(rows.map((r) => r.tvId)).toEqual(kept)
          const skips = warnings.filter(
            (w) => w.reason === 'invalid-id' || w.reason === 'duplicate-id'
          )
          expect(skips).toHaveLength(ids.length - kept.length)
        }
      )
    )
  })

  it('posters: always null or an allowed URL', () => {
    fc.assert(
      fc.property(rowCellsArb(1), (cells) => {
        const { posterUrl } = parseOne(cells)
        expect(
          posterUrl === null || (isAllowedPosterUrl(posterUrl) && posterUrl === posterUrl.trim())
        ).toBe(true)
      })
    )
  })
})
